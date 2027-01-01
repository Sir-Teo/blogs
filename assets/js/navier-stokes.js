/* High-Performance Radial Proof Singularity for Alpöge & Buckmaster's Lean 4
   Navier–Stokes finite-time blow-up formalization (tristanbuckmaster/navier-stokes):
   - Two-layer astrophotography starfield + subtle baked 6,570-edge real import web
     across all 2,270 Lean modules (616,060 lines, 30,038 theorems/lemmas) in 12
     radial libraries & 95 semantic prefix-family clusters.
   - Harmonious 360-degree inner mandala of 116 verified real spine declarations
     and 265 real dependency arcs converging into Solution.lean at (0, 0).
   - Instant bidirectional import/caller arcs (amber imports, blue callers) and
     live full Lean 4 proof reading for EVERY ONE of the 2,270 modules right inside
     the graph, with zero-wait hover prefetch, live search popover, ▶ Cascade
     inward proof collapse, smooth trackpad/wheel zoom, momentum pan, and mobile
     bottom-sheet drawer. */
(function () {
  'use strict';
  const rootFig = document.getElementById('ns-mega');
  if (!rootFig) return;

  const $ = (s, e = document) => e.querySelector(s);
  const all = (s, e = document) => [...e.querySelectorAll(s)];
  const num = (n, d = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmtPath = s => esc(s).replace(/([/.])/g, '$1<wbr>');
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const rgbCache = new Map();
  const alphaCache = new Map();

  function hexRgb(hex) {
    let hit = rgbCache.get(hex);
    if (hit) return hit;
    const h = (hex || '#6ea8ff').replace('#', '');
    hit = h.length === 3
      ? [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)]
      : [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    rgbCache.set(hex, hit);
    return hit;
  }

  function alpha(hex, a) {
    if (!hex || !hex.startsWith('#')) return hex;
    const q = (a * 200 + 0.5) | 0;
    const k = hex + '|' + q;
    let hit = alphaCache.get(k);
    if (hit === undefined) {
      const [r, g, b] = hexRgb(hex);
      hit = `rgba(${r},${g},${b},${(q / 200).toFixed(3)})`;
      if (alphaCache.size > 1200) alphaCache.clear();
      alphaCache.set(k, hit);
    }
    return hit;
  }

  function readTokens() {
    const cs = getComputedStyle(document.documentElement);
    const g = k => cs.getPropertyValue(k).trim();
    const dark = document.documentElement.dataset.theme === 'dark';
    return {
      dark,
      bg: g('--bg') || (dark ? '#0f0f12' : '#fcfbf9'),
      subtle: g('--subtle') || (dark ? '#17171b' : '#f4f2ee'),
      fg: g('--fg') || (dark ? '#f0efe9' : '#171716'),
      fg2: g('--fg-2') || (dark ? '#aba9a2' : '#4e4d49'),
      fg3: g('--fg-3') || (dark ? '#7e7c76' : '#6c6a65'),
      line: g('--line') || (dark ? '#252529' : '#e8e5de'),
      line2: g('--line-2') || (dark ? '#3b3a40' : '#d4d0c8'),
      blue: g('--accent') || (dark ? '#6ea8ff' : '#2563eb'),
      amber: dark ? '#f6bd4b' : '#b45309',
      gold: dark ? '#facc55' : '#a16207',
      orange: dark ? '#fb923c' : '#c2410c',
      good: dark ? '#34d399' : '#0f766e',
      teal: dark ? '#2dd4bf' : '#0d9488',
      violet: dark ? '#a78bfa' : '#6d28d9',
      slate: dark ? '#94a3b8' : '#475569',
      sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, Roboto, sans-serif',
      mono: 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace',
    };
  }

  function rrect(ctx, x, y, w, h, r = 6) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
  }

  function haloText(ctx, str, x, y, color, bg, align = 'left', font = null) {
    if (font) ctx.font = font;
    ctx.textAlign = align;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = bg;
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function quadPt(ax, ay, cx, cy, bx, by, t) {
    const u = 1 - t;
    return [u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by];
  }

  function ptOf(canvas, ev) {
    const r = canvas.getBoundingClientRect();
    return [ev.clientX - r.left, ev.clientY - r.top];
  }

  const LEAN_TOK = /\b(import|open|namespace|end|section|variable|universe|set_option|theorem|lemma|def|abbrev|structure|inductive|class|instance|noncomputable|private|protected|axiom|where|let|have|show|from|fun|match|with|if|then|else|do|return|by|in|forall|exists|deriving|extends|mutual)\b|\b(intro|intros|exact|apply|refine|obtain|rcases|cases|induction|rw|simp|simp_all|linarith|nlinarith|positivity|ring|omega|norm_num|ext|rfl|change|calc|constructor|use|left|right|contradiction|exfalso|trivial|decide|aesop|field_simp|push_neg|by_contra|by_cases|haveI|letI|simpa|convert|congr|specialize|generalize|clear|subst|assumption|funext|gcongr|norm_cast|push_cast|sorry)\b|(:=|→|←|↔|∀|∃|≤|≥|≠|∧|∨|¬|λ|⟨|⟩|∘|⁻¹|∣|∈|∉|⊆|∪|∩|∑|∏|∫|ℝ|ℂ|ℕ|ℤ|ℚ)/g;

  function highlightLeanLine(raw) {
    const cmIdx = raw.indexOf('--');
    const codePart = cmIdx >= 0 ? raw.slice(0, cmIdx) : raw;
    const cmPart = cmIdx >= 0 ? raw.slice(cmIdx) : '';
    const hi = esc(codePart).replace(LEAN_TOK, (m, kw, tac, sym) =>
      kw ? `<span class="kw">${kw}</span>` : tac ? `<span class="tac">${tac}</span>` : `<span class="sym">${sym}</span>`
    );
    return cmPart ? `${hi}<span class="cm">${esc(cmPart)}</span>` : hi;
  }

  function renderNumberedLean(lines, startIdx, endIdx, hiLine) {
    const parts = [];
    for (let i = startIdx; i < endIdx; i++) {
      const lno = i + 1;
      const cls = lno === hiLine ? 'ns-ln hi' : 'ns-ln';
      parts.push(`<div class="${cls}" data-no-zh data-ln="${lno}"><span class="ns-lno">${lno}</span><span class="ns-ltxt">${highlightLeanLine(lines[i])}</span></div>`);
    }
    return parts.join('');
  }

  // ------------------------------------------------ mount full radial cosmos
  function mountCosmos(fig, A) {
    const COMMIT = A.meta.commit;
    const REPO = A.meta.repo || 'tristanbuckmaster/navier-stokes';
    const GH_TREE = `https://github.com/${REPO}/tree/${COMMIT}/lean`;
    const GH_BLOB = `https://github.com/${REPO}/blob/${COMMIT}/lean`;
    const GH_RAW = `https://raw.githubusercontent.com/${REPO}/${COMMIT}/lean`;

    const clusters = A.clusters;   // [pIdx, tIdx, totFiles, dirFiles, totLines, x, y, label, ghSub]
    const files = A.files;         // [modName, cIdx, lines, thms, dist, x, y, [impIdx...]]
    const thms = A.theorems;       // {id, t, d, m, s, k, g, i, x, y, h, anc, desc, fi, ci, ln, u, code, tier}
    const edges = A.edges;         // [fromIdx (premise), toIdx (conclusion), rel]
    const terrs = A.territories;
    const megaLabels = A.megaLabels || [];
    const WRLD = A.world;
    const NC = clusters.length, NF = files.length, NT = thms.length;
    const MAX_H = WRLD.maxH || 14;

    const terrMid = terrs.map(tb => {
      const am = 0.5 * (tb.a0 + tb.a1);
      const ca = Math.cos(am), sa = Math.sin(am);
      const compact = tb.short
        .replace('CellReduct', 'CellRed')
        .replace('Uniqueness', 'Uniq.')
        .replace('Weak · Trans', 'Weak')
        .replace('Root & Spec', 'Root');
      return {
        am, ca, sa,
        ca0: Math.cos(tb.a0), sa0: Math.sin(tb.a0),
        rightSide: ca >= -0.05,
        fullLbl: `${tb.short} · ${tb.files}`,
        shortLbl: `${compact} · ${tb.files}`,
        miniLbl: compact,
      };
    });

    // ---- Precompute cluster hierarchy, file reverse callers, and lookup indices
    const clChildren = Array.from({ length: NC }, () => []);
    for (let i = 0; i < NC; i++) if (clusters[i][0] >= 0) clChildren[clusters[i][0]].push(i);
    for (let i = 0; i < NC; i++) clChildren[i].sort((a, b) => clusters[b][2] - clusters[a][2]);

    const clByTerrRoot = new Map();
    for (let i = 0; i < NC; i++) if (clusters[i][0] < 0) clByTerrRoot.set(terrs[clusters[i][1]].id, i);

    const clByTerr = Array.from({ length: terrs.length }, () => []);
    for (let i = 0; i < NC; i++) clByTerr[clusters[i][1]].push(i);
    const clBySize = Array.from({ length: NC }, (_, i) => i).sort((a, b) => clusters[b][2] - clusters[a][2]);

    const clFiles = Array.from({ length: NC }, () => []);
    const fileCallers = Array.from({ length: NF }, () => []);
    const fileByMod = new Map();
    const fileTerr = new Uint8Array(NF);
    const fileRad = new Float32Array(NF);
    const filePosInCl = new Int32Array(NF);

    for (let i = 0; i < NF; i++) {
      const f = files[i];
      fileByMod.set(f[0], i);
      filePosInCl[i] = clFiles[f[1]].length;
      clFiles[f[1]].push(i);
      fileTerr[i] = clusters[f[1]][1];
      fileRad[i] = clamp(1.35 + Math.log10(Math.max(10, f[2])) * 0.65, 1.5, 4.1);
      const imps = f[7];
      for (let j = 0; j < imps.length; j++) fileCallers[imps[j]].push(i);
    }

    // ---- Flat O(1) CSR Spatial Hash Grid over all 2,270 Lean modules (< 0.3ms build, zero GC!)
    const FGRID_N = 32, FGRID_MIN = -745, FGRID_INV = FGRID_N / 1490;
    const fGridOff = new Int32Array(FGRID_N * FGRID_N + 1);
    const fGridIds = new Int32Array(NF);
    {
      for (let i = 0; i < NF; i++) {
        const gx = clamp(((files[i][5] - FGRID_MIN) * FGRID_INV) | 0, 0, FGRID_N - 1);
        const gy = clamp(((files[i][6] - FGRID_MIN) * FGRID_INV) | 0, 0, FGRID_N - 1);
        fGridOff[gy * FGRID_N + gx + 1]++;
      }
      for (let c = 1; c < fGridOff.length; c++) fGridOff[c] += fGridOff[c - 1];
      const cur = new Int32Array(fGridOff);
      for (let i = 0; i < NF; i++) {
        const gx = clamp(((files[i][5] - FGRID_MIN) * FGRID_INV) | 0, 0, FGRID_N - 1);
        const gy = clamp(((files[i][6] - FGRID_MIN) * FGRID_INV) | 0, 0, FGRID_N - 1);
        fGridIds[cur[gy * FGRID_N + gx]++] = i;
      }
    }
    const terrStarIdx = Array.from({ length: terrs.length }, () => []);
    const placedBuf = new Float32Array(1024); // zero-allocation label collision buffer (up to 256 boxes)

    const thmById = new Map(thms.map((t, i) => [t.id, i]));
    const thmsByFile = Array.from({ length: NF }, () => []);
    const clToThms = Array.from({ length: NC }, () => []);
    for (let i = 0; i < NT; i++) {
      if (thms[i].fi >= 0) thmsByFile[thms[i].fi].push(i);
      if (thms[i].ci >= 0) clToThms[thms[i].ci].push(i);
    }
    const thmDeps = Array.from({ length: NT }, () => []);
    const thmDependents = Array.from({ length: NT }, () => []);
    for (const [u, v] of edges) { thmDependents[u].push(v); thmDeps[v].push(u); }

    function fileStem(fi) {
      const m = files[fi][0];
      const dot = m.lastIndexOf('.');
      return dot >= 0 ? m.slice(dot + 1) : m;
    }
    function fileRelPath(fi) {
      return files[fi][0].replace(/\./g, '/');
    }

    // ---- Live Lean 4 source fetcher & parser (ALL 2,270 modules!)
    const leanCache = new Map();

    function parseLeanSource(text) {
      const lines = text.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
      const imports = [], extImports = [], decls = [];
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        const im = /^import\s+([A-Za-z0-9_.']+)/.exec(ln);
        if (im) {
          const mod = im[1];
          if (fileByMod.has(mod)) imports.push(mod);
          else extImports.push(mod);
          continue;
        }
        const dm = /^(?:(?:private|protected|noncomputable|unsafe|partial)\s+)*(theorem|lemma|def|abbrev|structure|inductive|class|instance|axiom)\s+([^\s:({\[=]+)/.exec(ln);
        if (dm) decls.push({ kind: dm[1], name: dm[2], line: i + 1 });
      }
      return { status: 'ok', text, lines, imports, extImports, decls, bytes: text.length };
    }

    function loadLeanFile(relPath, onDone) {
      if (!relPath) return;
      const hit = leanCache.get(relPath);
      if (hit) {
        if (hit.status === 'ok' && onDone) onDone(hit);
        return;
      }
      leanCache.set(relPath, { status: 'loading' });
      fetch(`${GH_RAW}/${relPath}.lean`)
        .then(r => { if (!r.ok) throw Error(`HTTP ${r.status}`); return r.text(); })
        .then(txt => {
          const parsed = parseLeanSource(txt);
          leanCache.set(relPath, parsed);
          if (onDone) onDone(parsed);
        })
        .catch(err => {
          leanCache.set(relPath, { status: 'err', err: String(err.message || err) });
          if (onDone) onDone(leanCache.get(relPath));
        });
    }

    // ---- Cached Theme Palette (zero per-frame getComputedStyle!)
    let cachedT = null, terrCols = [], terrRgb = [], stratColMap = {}, sceneKey = '';
    const twCache = new Map();

    function refreshThemeCache() {
      cachedT = readTokens();
      terrCols = terrs.map(tb => cachedT[tb.color] || cachedT.blue);
      terrRgb = terrCols.map(hexRgb);
      stratColMap = { arith: cachedT.amber, est: cachedT.blue, ana: cachedT.good, dest: cachedT.blue };
      twCache.clear();
      alphaCache.clear();
      sceneKey = '';
    }
    refreshThemeCache();

    function measureW(font, str) {
      const k = font + '|' + str;
      let v = twCache.get(k);
      if (v === undefined) {
        ctx.font = font;
        v = ctx.measureText(str).width;
        if (twCache.size > 1400) twCache.clear();
        twCache.set(k, v);
      }
      return v;
    }

    // ---- Two-Layer Astrophotography + Baked 6,570-Edge Real Import Web!
    const BAKE_N = 2048, NEB_N = 512, BAKE_R = 738;
    const BAKE_SCALE = BAKE_N / (2 * BAKE_R);
    const NEB_SCALE = NEB_N / (2 * BAKE_R);
    let bakedTheme = null;

    const nebCanvas = document.createElement('canvas');
    nebCanvas.width = NEB_N; nebCanvas.height = NEB_N;
    const nebCtx = nebCanvas.getContext('2d');

    const starCanvas = document.createElement('canvas');
    starCanvas.width = BAKE_N; starCanvas.height = BAKE_N;
    const starCtx = starCanvas.getContext('2d');

    // Returns the steps, so the first bake can spread them over several tasks.
    function bakeSteps(T) {
      const steps = [];
      steps.push(() => {
      // 1. Soft cosmic nebula bloom around dense semantic clusters
      nebCtx.clearRect(0, 0, NEB_N, NEB_N);
      const nh = NEB_N / 2;
      nebCtx.globalCompositeOperation = T.dark ? 'lighter' : 'source-over';
      for (let i = 0; i < NC; i++) {
        const c = clusters[i];
        if (c[3] < 8) continue;
        const px = nh + c[5] * NEB_SCALE;
        const py = nh + c[6] * NEB_SCALE;
        const col = terrCols[c[1]];
        const rad = (10 + 18 * Math.log10(c[3] / 5)) * (NEB_N / 512);
        const op = T.dark
          ? clamp(0.065 + 0.08 * Math.log10(c[3] / 6), 0.06, 0.24)
          : clamp(0.03 + 0.04 * Math.log10(c[3] / 6), 0.025, 0.11);
        const g = nebCtx.createRadialGradient(px, py, 0, px, py, rad);
        g.addColorStop(0, alpha(col, op));
        g.addColorStop(0.55, alpha(col, op * 0.35));
        g.addColorStop(1, alpha(col, 0));
        nebCtx.fillStyle = g;
        nebCtx.beginPath(); nebCtx.arc(px, py, rad, 0, Math.PI * 2); nebCtx.fill();
      }
      nebCtx.globalCompositeOperation = 'source-over';
      });

      // 2. Crisp 2048x2048 canvas: subtle ambient 6,570-edge real import filament web + all 2,270 glowing stars!
      const bh = BAKE_N / 2;

      // Ambient 6,570 real import filaments grouped by source territory color
      steps.push(() => { starCtx.clearRect(0, 0, BAKE_N, BAKE_N); starCtx.lineWidth = 0.7; });
      terrs.forEach((_, ti) => steps.push(() => {
        starCtx.beginPath();
        for (let i = 0; i < NF; i++) {
          if (fileTerr[i] !== ti) continue;
          const f = files[i], imps = f[7];
          const x0 = bh + f[5] * BAKE_SCALE, y0 = bh + f[6] * BAKE_SCALE;
          for (let j = 0; j < imps.length; j++) {
            const g = files[imps[j]];
            const x1 = bh + g[5] * BAKE_SCALE, y1 = bh + g[6] * BAKE_SCALE;
            const mx = (x0 + x1) * 0.5 + (bh - (x0 + x1) * 0.5) * 0.14;
            const my = (y0 + y1) * 0.5 + (bh - (y0 + y1) * 0.14) * 0.14;
            starCtx.moveTo(x0, y0);
            starCtx.quadraticCurveTo(mx, my, x1, y1);
          }
        }
        starCtx.strokeStyle = alpha(terrCols[ti], T.dark ? 0.075 : 0.055);
        starCtx.stroke();
      }));

      // All 2,270 real .lean file stars (luminous halos + hot cores weighted by real line count!)
      for (let from = 0; from < NF; from += 500) steps.push(() => { for (let i = from; i < Math.min(NF, from + 500); i++) {
        const f = files[i], ti = fileTerr[i], col = terrCols[ti];
        const px = bh + f[5] * BAKE_SCALE, py = bh + f[6] * BAKE_SCALE;
        const r = fileRad[i] * 1.45;
        const haloR = r * (f[2] > 500 ? 3.8 : 2.5);
        starCtx.fillStyle = alpha(col, T.dark ? 0.24 : 0.16);
        starCtx.beginPath(); starCtx.arc(px, py, haloR, 0, Math.PI * 2); starCtx.fill();
        starCtx.fillStyle = alpha(col, T.dark ? 0.92 : 0.82);
        starCtx.beginPath(); starCtx.arc(px, py, r, 0, Math.PI * 2); starCtx.fill();
        if (T.dark && f[2] > 180) {
          starCtx.fillStyle = 'rgba(255,255,255,0.72)';
          starCtx.beginPath(); starCtx.arc(px, py, r * 0.45, 0, Math.PI * 2); starCtx.fill();
        }
      } });
      return steps;
    }
    let baking = false;
    async function firstBake(T) {
      baking = true;
      // Drawing one pixel from the canvas makes the browser finish what the step queued up.
      for (const step of bakeSteps(T)) await window.inTurn(() => { step(); sceneCtx.drawImage(starCanvas, 0, 0, 1, 1); });
      await window.inTurn(() => sceneCtx.drawImage(nebCanvas, 0, 0, 1, 1));
      bakedTheme = T.dark ? 'dark' : 'light';
      baking = false;
    }

    function ensureBaked(T) {
      const key = T.dark ? 'dark' : 'light';
      if (bakedTheme !== key) {
        bakedTheme = key;
        bakeSteps(T).forEach(step => step());
      }
    }

    // ---- Landmarks & bottom quick-jump pills
    const LANDMARK_THMS = new Map([
      ['sol-both', 'Solution.lean'],
      ['sol-space', 'R³ blow-up'],
      ['sol-torus', 'T³ blow-up'],
      ['sol-ext-orbit', 'Thm 7.1 orbit'],
      ['sol-frac-cell', 'Frac α=501/500'],
      ['mod-fixed-point', 'FixedPointBox'],
      ['sol-piece-weak', 'Prop B.1 mult.'],
      ['mod-cell-calc', 'Prop B.4 cells'],
      ['mod-spectral', 'RealDichotomy'],
      ['mod-cutoff', 'CutoffBounds'],
      ['mod-torus-red', 'Galilean T³'],
      ['mod-cert-torus-main', 'Weak → smooth'],
      ['mod-freqtr', 'FreqTr (59↑)'],
      ['sol-azim', 'Azimuthal gain'],
    ]);

    const JUMPS = [
      { id: 'sol-both', type: 'thm', label: 'Solution.lean' },
      { id: 'sol-space', type: 'thm', label: 'R³ Blow-up' },
      { id: 'sol-torus', type: 'thm', label: 'T³ Blow-up' },
      { id: 'sol-ext-orbit', type: 'thm', label: 'Thm 7.1' },
      { id: 'mod-fixed-point', type: 'thm', label: 'FixedPoint' },
      { id: 'sol-piece-weak', type: 'thm', label: 'Prop B.1' },
      { id: 'mod-cell-calc', type: 'thm', label: 'Prop B.4' },
      { id: 'sol-frac-cell', type: 'thm', label: 'Frac 501/500' },
      { id: 'CertCell', type: 'terr', label: 'CertCell 462' },
      { id: 'FracCell', type: 'terr', label: 'FracCell 488' },
    ];

    const defaultThm = thmById.has('sol-both') ? thmById.get('sol-both') : 0;
    const S = {
      fullscreen: false,
      drawerOpen: false,
      drawerWide: false,
      sheetTall: false,
      codeTab: 'full',
      showAllLines: false,
      dirFilter: '',
      dirLimit: 80,
      selType: 'thm',        // 'thm' | 'dir' | 'file'
      selThm: defaultThm,
      selDir: -1,            // cluster index
      selFile: -1,           // file index in files[]
      selLine: thms[defaultThm].ln || 0,
      history: [],
      hovType: null,         // 'thm' | 'dir' | 'file' | null
      hovIdx: -1,
      hovTerr: -1,
      peekPt: null,
      cam: { x: 0, y: 0, k: 0.40 },
      baseK: 0.40,
      camTarget: null,
      vel: { x: 0, y: 0 },
      camInited: false,
      phase: 0.35,
      cascade: -1,
      cascadeFreeze: false,
      needsDraw: true,
      dirtyDom: true,
      lastPhotons: 1,
    };

    let mask = null;
    function rebuildMask() {
      const ancThm = new Uint8Array(NT);
      const descThm = new Uint8Array(NT);
      const litCl = new Uint8Array(NC);
      const litFile = new Uint8Array(NF); // 1 = in cluster/caller, 2 = primary, 3 = import
      if (S.selType === 'thm' && S.selThm >= 0) {
        const start = S.selThm;
        const q1 = [start];
        while (q1.length) { const u = q1.pop(); for (const d of thmDeps[u]) if (!ancThm[d]) { ancThm[d] = 1; q1.push(d); } }
        const q2 = [start];
        while (q2.length) { const u = q2.pop(); for (const c of thmDependents[u]) if (!descThm[c]) { descThm[c] = 1; q2.push(c); } }
        if (thms[start].fi >= 0) litFile[thms[start].fi] = 2;
      } else if (S.selType === 'dir' && S.selDir >= 0) {
        const q = [S.selDir];
        litCl[S.selDir] = 2;
        const seedThms = [];
        while (q.length) {
          const u = q.pop();
          for (const ti of clToThms[u]) { descThm[ti] = 1; seedThms.push(ti); }
          for (const fi of clFiles[u]) litFile[fi] = 1;
          for (const ch of clChildren[u]) if (!litCl[ch]) { litCl[ch] = 1; q.push(ch); }
        }
        while (seedThms.length) {
          const u = seedThms.pop();
          for (const c of thmDependents[u]) if (!descThm[c]) { descThm[c] = 1; seedThms.push(c); }
        }
      } else if (S.selType === 'file' && S.selFile >= 0) {
        const fi = S.selFile;
        litFile[fi] = 2;
        litCl[files[fi][1]] = 2;
        for (const im of files[fi][7]) litFile[im] = 3;
        for (const ca of fileCallers[fi]) if (!litFile[ca]) litFile[ca] = 1;
        const seed = [...thmsByFile[fi]];
        for (const ti of seed) descThm[ti] = 1;
        while (seed.length) {
          const u = seed.pop();
          for (const c of thmDependents[u]) if (!descThm[c]) { descThm[c] = 1; seed.push(c); }
        }
      }
      mask = { ancThm, descThm, litCl, litFile };
    }
    rebuildMask();

    function pushHistory() {
      const snap = S.selType === 'thm'
        ? { type: 'thm', thm: S.selThm }
        : S.selType === 'file' && S.selFile >= 0
          ? { type: 'file', fi: S.selFile }
          : S.selType === 'dir' && S.selDir >= 0
            ? { type: 'dir', ci: S.selDir }
            : null;
      if (!snap) return;
      const top = S.history[S.history.length - 1];
      if (top && top.type === snap.type && top.thm === snap.thm && top.ci === snap.ci && top.fi === snap.fi) return;
      S.history.push(snap);
      if (S.history.length > 30) S.history.shift();
    }

    function activeRelPath() {
      if (S.selType === 'file' && S.selFile >= 0) return fileRelPath(S.selFile);
      if (S.selType === 'thm' && S.selThm >= 0 && thms[S.selThm].m) return thms[S.selThm].m.replace(/\./g, '/');
      return null;
    }

    function maybeLoadProof() {
      const rel = activeRelPath();
      if (!rel || (!S.drawerOpen && S.selType !== 'file')) return;
      loadLeanFile(rel, () => { S.dirtyDom = true; requestDraw(); });
    }

    function selectTheorem(idx, { fit = true, animate = true, record = true } = {}) {
      if (record) pushHistory();
      S.cascade = -1; S.cascadeFreeze = false; S.vel.x = 0; S.vel.y = 0; S.peekPt = null;
      S.hovType = null; S.hovIdx = -1; S.hovTerr = -1;
      S.selType = 'thm'; S.selThm = idx; S.selDir = -1; S.selFile = -1;
      S.selLine = thms[idx].ln || 0;
      S.codeTab = 'full'; S.showAllLines = false;
      rebuildMask();
      maybeLoadProof();
      if (fit) {
        if (thms[idx].id === 'sol-both' && !S.drawerOpen) fitFullNow(animate);
        else fitSelection(animate);
      }
      S.dirtyDom = true; requestDraw();
    }

    function selectCluster(ci, { fit = true, animate = true, record = true } = {}) {
      if (record) pushHistory();
      S.cascade = -1; S.cascadeFreeze = false; S.vel.x = 0; S.vel.y = 0; S.peekPt = null;
      S.hovType = null; S.hovIdx = -1; S.hovTerr = -1;
      S.selType = 'dir'; S.selDir = ci; S.selThm = -1; S.selFile = -1;
      S.selLine = 0; S.dirFilter = ''; S.dirLimit = 80;
      rebuildMask();
      if (fit) fitSelection(animate);
      S.dirtyDom = true; requestDraw();
    }

    function selectFile(fi, { openDrawer = true, fit = true, animate = true, record = true, line = 0 } = {}) {
      if (fi < 0 || fi >= NF) return;
      if (record) pushHistory();
      S.cascade = -1; S.cascadeFreeze = false; S.vel.x = 0; S.vel.y = 0; S.peekPt = null;
      S.hovType = null; S.hovIdx = -1; S.hovTerr = -1;
      S.selType = 'file'; S.selFile = fi; S.selDir = files[fi][1]; S.selThm = -1;
      S.selLine = line; S.codeTab = 'full'; S.showAllLines = false;
      if (openDrawer) S.drawerOpen = true;
      rebuildMask();
      maybeLoadProof();
      if (fit) fitSelection(animate);
      S.dirtyDom = true; requestDraw();
    }

    function goBack() {
      const prev = S.history.pop();
      if (!prev) return;
      if (prev.type === 'thm') selectTheorem(prev.thm, { record: false });
      else if (prev.type === 'dir') selectCluster(prev.ci, { record: false });
      else if (prev.type === 'file') selectFile(prev.fi, { record: false });
    }

    // ---- Build pure minimal DOM shell
    const el = document.createElement('div');
    el.className = 'ns-body';
    el.innerHTML =
      `<div class="ns-stage">` +
        `<canvas class="ns-canvas scroll-safe" tabindex="0" role="img" aria-label="Map of ${num(A.meta.files)} Lean modules in ${terrs.length} libraries, linked by their imports and converging on Solution.lean. The selected item is described below the map. Keys: slash to search, Space for the cascade, plus and minus to zoom, 0 to reset, I for the proof, F for fullscreen."></canvas>` +
        `<div class="ns-hud-tl"><b>${num(A.meta.repoFiles)}</b><span class="ns-meta-long"> files · <b>${Math.round(A.meta.lines / 1000)}k</b> lines · <b>${num(A.meta.importEdges)}</b> imports</span> → <span class="blue">Solution.lean</span></div>` +
        `<div class="ns-hud-tr">` +
          `<div class="ns-search-wrap">` +
            `<button type="button" class="ns-search-toggle" data-open-search aria-label="Search Lean proofs">⌕ Search</button>` +
            `<input type="search" class="ns-search" placeholder="Search… (/)" aria-label="Search Lean theorems, libraries, and files">` +
            `<button type="button" class="ns-search-close" data-close-search aria-label="Close search">×</button>` +
            `<div class="ns-search-pop" hidden></div>` +
          `</div>` +
          `<button type="button" class="ns-cascade-btn" data-cascade aria-pressed="false" title="Replay inward proof collapse (Space)">▶ Cascade</button>` +
          `<div class="ns-hud-btns">` +
            `<button type="button" class="ns-zoom-read" data-hud="full" hidden title="Reset zoom to 1× (0)">1.0×</button>` +
            `<button type="button" data-hud="zin" title="Zoom in (+)">+</button>` +
            `<button type="button" data-hud="zout" title="Zoom out (−)">−</button>` +
            `<button type="button" data-hud="fit" title="Zoom to selection">Fit</button>` +
            `<button type="button" data-hud="full" title="Reset full cosmos (R / 0)">Reset</button>` +
            `<button type="button" data-hud="code" aria-pressed="false" title="Inspect Lean 4 proof (I)">{ }</button>` +
            `<button type="button" data-hud="fs" title="Fullscreen (F / Esc)">⤢</button>` +
          `</div>` +
        `</div>` +
        `<div class="ns-mob-zoom" aria-label="Zoom controls">` +
          `<button type="button" data-hud="zin" aria-label="Zoom in">+</button>` +
          `<button type="button" data-hud="zout" aria-label="Zoom out">−</button>` +
          `<button type="button" data-hud="full" hidden aria-label="Reset view">↺</button>` +
        `</div>` +
        `<div class="ns-gesture-toast" aria-hidden="true">Two fingers to pan and zoom · ⤢ for fullscreen</div>` +
        `<div class="ns-sheet-scrim" hidden></div>` +
        `<aside class="ns-drawer" hidden aria-label="Lean 4 proof inspector"></aside>` +
        `<div class="ns-hud-bot">` +
          JUMPS.map(j =>
            `<button type="button" data-jump="${esc(j.id)}" data-jtype="${j.type}" aria-pressed="${j.id === 'sol-both'}">${esc(j.label)}</button>`
          ).join('') +
        `</div>` +
      `</div>` +
      `<p class="ns-foot" aria-live="polite"></p>`;
    fig.insertBefore(el, $('figcaption', fig));
    fig.classList.add('ready');

    const stageEl = $('.ns-stage', el);
    const canvas = $('.ns-canvas', el);
    const ctx = canvas.getContext('2d', { alpha: false });
    const sceneCanvas = document.createElement('canvas');
    const sceneCtx = sceneCanvas.getContext('2d', { alpha: false });
    let cachedPhotons = [];
    const footEl = $('.ns-foot', el);
    const searchEl = $('.ns-search', el);
    const searchPop = $('.ns-search-pop', el);
    const searchOpenBtn = $('[data-open-search]', el);
    const searchCloseBtn = $('[data-close-search]', el);
    const cascadeBtn = $('[data-cascade]', el);
    const hudBtns = $('.ns-hud-btns', el);
    const mobZoom = $('.ns-mob-zoom', el);
    const mobResetBtn = $('[data-hud="full"]', mobZoom);
    const zoomRead = $('.ns-zoom-read', el);
    const gestureToast = $('.ns-gesture-toast', el);
    const scrimEl = $('.ns-sheet-scrim', el);
    const drawerEl = $('.ns-drawer', el);
    const hudBot = $('.ns-hud-bot', el);

    const isMobileSheet = () => window.innerWidth <= 720;
    let toastTimer = 0;

    function syncTouchAction() {
      const relZ = S.cam.k / Math.max(0.01, S.baseK);
      const offCenter = Math.hypot(S.cam.x, S.cam.y) > 28;
      canvas.classList.toggle('scroll-safe', !S.fullscreen);
      if (mobResetBtn) mobResetBtn.hidden = !(relZ > 1.12 || offCenter);
    }

    function flashGestureToast(msg) {
      if (!gestureToast) return;
      if (msg) gestureToast.textContent = msg;
      gestureToast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => gestureToast.classList.remove('show'), 1800);
    }

    // ---- Cached Stage Geometry
    let stageW = 800, stageH = 600, canvasDpr = 1;

    function computeHeight(w) {
      if (S.fullscreen) {
        const vvH = window.visualViewport ? window.visualViewport.height : window.innerHeight;
        return Math.max(320, Math.round(stageEl.clientHeight || vvH - 64));
      }
      const vh = window.innerHeight || 800;
      if (w < 640) return clamp(Math.round(w * 1.18), 440, Math.round(vh * 0.68));
      return clamp(Math.round(w * 0.72), 480, Math.min(680, Math.round(vh * 0.76)));
    }

    function syncStageSize() {
      const nw = Math.max(300, Math.round(stageEl.clientWidth || stageEl.getBoundingClientRect().width || 800));
      const nh = computeHeight(nw);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const changed = nw !== stageW || nh !== stageH || dpr !== canvasDpr;
      stageW = nw; stageH = nh; canvasDpr = dpr;
      if (canvas.width !== Math.round(nw * dpr) || canvas.height !== Math.round(nh * dpr)) {
        canvas.width = Math.round(nw * dpr);
        canvas.height = Math.round(nh * dpr);
        sceneCanvas.width = canvas.width;
        sceneCanvas.height = canvas.height;
        canvas.style.width = nw + 'px';
        canvas.style.height = nh + 'px';
        sceneKey = '';
      }
      return changed;
    }
    syncStageSize();

    function drawerLayout(w, h) {
      if (!S.drawerOpen) return { rx: 0, ry: 0 };
      if (isMobileSheet()) return { rx: 0, ry: S.fullscreen && !S.sheetTall ? Math.round(h * 0.56) : 0 };
      return { rx: S.drawerWide ? Math.min(560, Math.round(w * 0.56)) + 20 : 356, ry: 0 };
    }

    function fitFullTarget(w, h) {
      const padX = w < 640 ? Math.round(clamp(w * 0.10, 32, 48)) : 108;
      const padT = 50, padB = 54;
      const span = WRLD.r * 2;
      const k = Math.min((w - 2 * padX) / span, (h - padT - padB) / span);
      return { x: 0, y: (padB - padT) / (2 * k), k };
    }

    function fitFullNow(animate = false) {
      const tgt = fitFullTarget(stageW, stageH);
      S.baseK = tgt.k; S.vel.x = 0; S.vel.y = 0;
      if (!animate || reducedMotion()) { S.cam = { ...tgt }; S.camTarget = null; }
      else S.camTarget = tgt;
      S.camInited = true;
      syncTouchAction();
    }

    function fitSelection(animate = true) {
      const w = stageW, h = stageH;
      const { rx, ry } = drawerLayout(w, h);
      const availW = Math.max(180, w - (rx ? rx + 24 : 50));
      const availH = Math.max(160, h - (ry ? ry + 56 : 92));
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      const add = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
      let maxK = 6.5;

      if (S.selType === 'file' && S.selFile >= 0) {
        const f = files[S.selFile];
        add(f[5], f[6]);
        // Frame the file cleanly with its local cluster neighborhood
        x0 -= 68; x1 += 68; y0 -= 68; y1 += 68;
        maxK = 4.6;
      } else if (S.selType === 'thm' && S.selThm >= 0) {
        const t = thms[S.selThm];
        if (t.id === 'sol-both') {
          const k = Math.min(availW / 760, availH / 760);
          const tgt = { x: (rx * 0.5) / k, y: (ry * 0.5 + 8) / k, k };
          if (!animate || reducedMotion()) { S.cam = { ...tgt }; S.camTarget = null; } else S.camTarget = tgt;
          return;
        }
        add(t.x, t.y);
        for (let i = 0; i < NT; i++) if (mask.ancThm[i] || mask.descThm[i]) add(thms[i].x, thms[i].y);
        if (t.fi >= 0) add(files[t.fi][5], files[t.fi][6]);
      } else if (S.selType === 'dir' && S.selDir >= 0) {
        for (let i = 0; i < NF; i++) if (mask.litFile[i]) add(files[i][5], files[i][6]);
        if (!isFinite(x0)) add(clusters[S.selDir][5], clusters[S.selDir][6]);
        x0 -= 44; x1 += 44; y0 -= 44; y1 += 44;
      }
      if (!isFinite(x0)) { fitFullNow(animate); return; }
      const spanX = Math.max(140, (x1 - x0) + 100);
      const spanY = Math.max(140, (y1 - y0) + 100);
      const k = clamp(Math.min(availW / spanX, availH / spanY), 0.30, maxK);
      const tgt = { x: (x0 + x1) / 2 + (rx * 0.5) / k, y: (y0 + y1) / 2 + (ry * 0.5 + 10) / k, k };
      S.vel.x = 0; S.vel.y = 0;
      if (!animate || reducedMotion()) { S.cam = { ...tgt }; S.camTarget = null; }
      else S.camTarget = tgt;
    }

    function smoothZoomBy(factor, sx = stageW / 2, sy = stageH / 2, instant = false) {
      const minK = fitFullTarget(stageW, stageH).k * 0.78;
      const base = S.camTarget || S.cam;
      const wx = base.x + (sx - stageW / 2) / base.k;
      const wy = base.y + (sy - stageH / 2) / base.k;
      const nk = clamp(base.k * factor, minK, 22);
      const nx = wx - (sx - stageW / 2) / nk;
      const ny = wy - (sy - stageH / 2) / nk;
      S.vel.x = 0; S.vel.y = 0;
      if (instant || reducedMotion()) { S.cam = { x: nx, y: ny, k: nk }; S.camTarget = null; }
      else S.camTarget = { x: nx, y: ny, k: nk };
      requestDraw();
    }

    // ---- Frosted Glass Lean 4 Proof Inspector Drawer
    const fmtTitle = s => esc(s).replace(/\.lean$/, '<wbr>.lean').replace(/([a-z])([A-Z])/g, '$1<wbr>$2');
    function drawerHeaderHtml(titleText) {
      return (
        `<div class="ns-sheet-grab" data-sheet-grab role="button" tabindex="0" aria-label="Drag to resize or close inspector"></div>` +
        `<div class="ns-drawer-head">` +
          `<div class="ns-drawer-title" title="${esc(titleText)}">${fmtTitle(titleText)}</div>` +
          `<div class="ns-drawer-acts">` +
            (S.history.length ? `<button type="button" class="ns-drawer-btn" data-drawer-back title="Back ([)">←</button>` : '') +
            `<button type="button" class="ns-drawer-btn" data-drawer-tall aria-pressed="${S.sheetTall}" aria-label="${S.sheetTall ? 'Half sheet' : 'Expand sheet'}">${S.sheetTall ? '↓' : '↑'}</button>` +
            `<button type="button" class="ns-drawer-btn" data-drawer-wide aria-pressed="${S.drawerWide}" title="${S.drawerWide ? 'Compact drawer (W)' : 'Expand proof reader (W)'}">${S.drawerWide ? '⇥' : '⇤'}</button>` +
            `<button type="button" class="ns-drawer-btn" data-close-drawer aria-label="Close inspector">×</button>` +
          `</div>` +
        `</div>`
      );
    }

    function proofCodeSectionHtml(relPath, fallbackExcerpt, targetLine, ghUrl, preImps, preCallers) {
      const entry = relPath ? leanCache.get(relPath) : null;
      const hasFull = entry && entry.status === 'ok';
      const showFull = hasFull && S.codeTab === 'full';
      const isLoading = entry && entry.status === 'loading';
      const isErr = entry && entry.status === 'err';
      let barHtml = '';
      if (relPath) {
        barHtml =
          `<div class="ns-code-bar">` +
            `<div class="ns-code-tabs">` +
              `<button type="button" data-code-tab="full" aria-pressed="${S.codeTab === 'full'}">${hasFull ? `Full proof (${num(entry.lines.length)}L)` : isLoading ? 'Loading…' : 'Full proof'}</button>` +
              (fallbackExcerpt ? `<button type="button" data-code-tab="excerpt" aria-pressed="${S.codeTab === 'excerpt'}">Excerpt</button>` : '') +
            `</div>` +
            `<div class="ns-code-mini">` +
              (hasFull ? `<button type="button" data-copy-proof>Copy</button>` : '') +
              `<a href="${esc(ghUrl)}" target="_blank" rel="noopener">GitHub ↗</a>` +
            `</div>` +
          `</div>`;
      }

      let declsHtml = '', importsHtml = '', callersHtml = '', bodyHtml = '';
      if (showFull) {
        const lines = entry.lines;
        const cap = 420;
        let s0 = 0, e0 = lines.length;
        if (!S.showAllLines && lines.length > cap) {
          if (targetLine > 120) { s0 = Math.max(0, targetLine - 50); e0 = Math.min(lines.length, s0 + cap); }
          else e0 = cap;
        }
        bodyHtml =
          `<div class="ns-proof-box" data-proof-box>` +
            renderNumberedLean(lines, s0, e0, targetLine) +
            (e0 - s0 < lines.length
              ? `<div class="ns-proof-status"><button type="button" class="ns-drawer-btn" data-show-all-lines>Show all ${num(lines.length)} lines (currently L${s0 + 1}–${e0})</button></div>`
              : '') +
          `</div>`;
        if (entry.decls.length > 1) {
          declsHtml =
            `<div class="ns-drawer-sec"><span>Declarations in file (${entry.decls.length})</span></div>` +
            `<div class="ns-drawer-links">` +
              entry.decls.slice(0, 20).map(dc =>
                `<button type="button" class="dec" data-goto-line="${dc.line}" title="${esc(dc.kind + ' ' + dc.name)} · L${dc.line}">${esc(dc.name.split('.').slice(-1)[0])} <span style="opacity:.6">L${dc.line}</span></button>`
              ).join('') +
            `</div>`;
        }
      } else if (fallbackExcerpt) {
        const exLines = fallbackExcerpt.split('\n');
        bodyHtml =
          `<div class="ns-proof-box" data-proof-box>` +
            renderNumberedLean(exLines, 0, exLines.length, 0) +
            (isLoading ? `<div class="ns-proof-status">Fetching complete ${esc(relPath)}.lean…</div>` : '') +
            (isErr ? `<div class="ns-proof-status">Full source unavailable offline (${esc(entry.err)}). Showing cached declaration.</div>` : '') +
          `</div>`;
      } else if (isLoading) {
        bodyHtml = `<div class="ns-proof-box"><div class="ns-proof-status">Loading ${esc(relPath)}.lean…</div></div>`;
      } else if (isErr) {
        bodyHtml = `<div class="ns-proof-box"><div class="ns-proof-status">Could not fetch ${esc(relPath)}.lean (${esc(entry.err)}). <a class="ns-drawer-gh" href="${esc(ghUrl)}" target="_blank" rel="noopener">Open on GitHub ↗</a></div></div>`;
      }

      if (preImps && preImps.length) {
        importsHtml =
          `<div class="ns-drawer-sec"><span>Imports (${preImps.length} in-repo)</span>` +
            `<button type="button" data-fit-imports>Trace on map</button>` +
          `</div>` +
          `<div class="ns-drawer-links">` +
            preImps.slice(0, 26).map(fi =>
              `<button type="button" class="up" data-open-file="${fi}" title="Open ${esc(files[fi][0])}">${esc(fileStem(fi))}</button>`
            ).join('') +
          `</div>`;
      }
      if (preCallers && preCallers.length) {
        callersHtml =
          `<div class="ns-drawer-sec"><span>Imported by (${preCallers.length} modules)</span></div>` +
          `<div class="ns-drawer-links">` +
            preCallers.slice(0, 22).map(fi =>
              `<button type="button" class="dn" data-open-file="${fi}" title="Open ${esc(files[fi][0])}">${esc(fileStem(fi))}</button>`
            ).join('') +
          `</div>`;
      }

      return { barHtml, bodyHtml, declsHtml, importsHtml, callersHtml };
    }

    function collectClusterFiles(ci) {
      const out = [];
      const q = [ci];
      const seen = new Uint8Array(NC);
      seen[ci] = 1;
      while (q.length) {
        const u = q.pop();
        for (const fi of clFiles[u]) out.push(fi);
        for (const ch of clChildren[u]) if (!seen[ch]) { seen[ch] = 1; q.push(ch); }
      }
      out.sort((a, b) => files[b][2] - files[a][2]);
      return out;
    }

    function renderClusterFileList(ci) {
      const listEl = $('[data-file-list]', drawerEl);
      if (!listEl) return;
      const allF = collectClusterFiles(ci);
      const q = S.dirFilter.trim().toLowerCase();
      const hits = [];
      for (let i = 0; i < allF.length; i++) {
        const fi = allF[i];
        if (!q || files[fi][0].toLowerCase().includes(q)) {
          hits.push(fi);
          if (hits.length >= S.dirLimit + 1) break;
        }
      }
      const hasMore = hits.length > S.dirLimit;
      const show = hasMore ? hits.slice(0, S.dirLimit) : hits;
      const countEl = $('[data-file-count]', drawerEl);
      if (countEl) {
        countEl.textContent = q ? `${hasMore ? S.dirLimit + '+' : hits.length} matching of ${num(allF.length)}` : `${num(allF.length)} .lean proofs (by size)`;
      }
      if (!show.length) {
        listEl.innerHTML = `<div class="ns-proof-status">No .lean files match “${esc(S.dirFilter)}”.</div>`;
        return;
      }
      listEl.innerHTML =
        show.map(fi =>
          `<button type="button" data-open-file="${fi}">` +
            `<span class="fl-name">${esc(fileStem(fi))}.lean</span><span class="fl-go">${num(files[fi][2])}L →</span>` +
          `</button>`
        ).join('') +
        (hasMore ? `<button type="button" class="ns-file-more" data-more-files>+ Show 120 more</button>` : '');
    }

    function renderDrawer() {
      const sheetMode = S.drawerOpen && isMobileSheet();
      drawerEl.hidden = !S.drawerOpen;
      drawerEl.classList.toggle('wide', S.drawerWide);
      drawerEl.classList.toggle('sheet-tall', S.sheetTall);
      if (scrimEl) scrimEl.hidden = !sheetMode;
      document.body.style.overflow = (S.fullscreen || sheetMode) ? 'hidden' : '';
      const codeBtn = $('[data-hud="code"]', hudBtns);
      if (codeBtn) codeBtn.setAttribute('aria-pressed', String(S.drawerOpen));
      if (!S.drawerOpen) return;

      if (S.selType === 'file' && S.selFile >= 0) {
        const fi = S.selFile, f = files[fi], cl = clusters[f[1]], tb = terrs[cl[1]];
        const rel = fileRelPath(fi), stem = fileStem(fi);
        const hosted = thmsByFile[fi];
        const sibs = clFiles[f[1]], pos = filePosInCl[fi];
        const prevFi = sibs.length > 1 ? sibs[(pos - 1 + sibs.length) % sibs.length] : -1;
        const nextFi = sibs.length > 1 ? sibs[(pos + 1) % sibs.length] : -1;
        if (nextFi >= 0) loadLeanFile(fileRelPath(nextFi)); // zero-wait prefetch for sibling stepping!
        const ghUrl = `${GH_BLOB}/${rel}.lean${S.selLine ? `#L${S.selLine}` : ''}`;
        const sec = proofCodeSectionHtml(rel, '', S.selLine, ghUrl, f[7], fileCallers[fi]);
        drawerEl.innerHTML =
          drawerHeaderHtml(`${stem}.lean`) +
          `<div class="ns-drawer-scroll">` +
            `<div class="ns-drawer-meta">` +
              `<span class="ns-tag amber">Lean 4 file</span>` +
              `<span class="ns-tag">${esc(tb.short)}</span>` +
              `<span class="ns-tag">${num(f[2])} lines</span>` +
              `<span class="ns-tag good">${f[3]} thms</span>` +
              `<span class="ns-tag blue">${f[7].length}↑ · ${fileCallers[fi].length}↓</span>` +
              (f[4] >= 0 ? `<span class="ns-tag">depth ${f[4]}</span>` : '') +
            `</div>` +
            `<div class="ns-drawer-path">` +
              `<button type="button" data-jump-dir="${f[1]}">← ${esc(cl[7])} (${num(cl[2])})</button>` +
              (sibs.length > 1
                ? `<span class="ns-sib-nav">` +
                    `<button type="button" data-open-file="${prevFi}" title="Previous file in cluster (,)">‹</button>` +
                    `<span class="ns-sib-pos">${pos + 1}/${sibs.length}</span>` +
                    `<button type="button" data-open-file="${nextFi}" title="Next file in cluster (.)">›</button>` +
                  `</span>`
                : '') +
              `<span>${fmtPath(f[0])}</span>` +
            `</div>` +
            (hosted.length
              ? `<div class="ns-drawer-sec"><span>Verified spine declarations (${hosted.length})</span></div>` +
                `<div class="ns-drawer-links">${hosted.map(ti => `<button type="button" class="dn" data-jump-thm="${ti}">${esc(thms[ti].d.split('.').slice(-1)[0])}</button>`).join('')}</div>`
              : '') +
            sec.barHtml + sec.bodyHtml + sec.declsHtml + sec.importsHtml + sec.callersHtml +
          `</div>`;
      } else if (S.selType === 'thm' && S.selThm >= 0) {
        const idx = S.selThm, t = thms[idx];
        const up = thmDeps[idx], dn = thmDependents[idx];
        const rel = t.m ? t.m.replace(/\./g, '/') : '';
        const stratName = { arith: 'Cell & coercive supply', est: 'Certificate & fixed point', ana: 'Blow-up on R³ & T³', dest: 'Solution.lean' }[t.s] || t.s;
        const ghUrl = t.u || (rel ? `${GH_BLOB}/${rel}.lean` : GH_TREE);
        const fImps = t.fi >= 0 ? files[t.fi][7] : [];
        const fCallers = t.fi >= 0 ? fileCallers[t.fi] : [];
        const sec = proofCodeSectionHtml(rel, t.code, S.selLine, ghUrl, fImps, fCallers);
        drawerEl.innerHTML =
          drawerHeaderHtml(t.t) +
          `<div class="ns-drawer-scroll">` +
            `<div class="ns-drawer-meta">` +
              `<span class="ns-tag blue">${esc(stratName)}</span>` +
              `<span class="ns-tag">${esc(t.k)}</span>` +
              (t.tier ? `<span class="ns-tag good">${esc(t.tier)}</span>` : '') +
              `<span class="ns-tag">depth ${t.h}</span>` +
            `</div>` +
            `<p>${esc(t.g)}${t.i && t.i !== t.g ? ' ' + esc(t.i) : ''}</p>` +
            (t.fi >= 0
              ? `<div class="ns-drawer-path">` +
                  `<button type="button" data-open-file="${t.fi}" title="Fly to star in outer cosmos">✦ ${esc(fileStem(t.fi))}.lean (${num(files[t.fi][2])}L)</button>` +
                  `<button type="button" data-jump-dir="${t.ci}">${esc(clusters[t.ci][7])}</button>` +
                `</div>`
              : '') +
            sec.barHtml + sec.bodyHtml +
            (up.length ? `<div class="ns-drawer-sec"><span>Spine prerequisites (${up.length} · ${t.anc} total)</span></div>` +
              `<div class="ns-drawer-links">${up.map(u => `<button type="button" class="up" data-jump-thm="${u}" title="${esc(thms[u].t)}">${esc(thms[u].d.split('.').slice(-1)[0])}</button>`).join('')}</div>` : '') +
            (dn.length ? `<div class="ns-drawer-sec"><span>Used by (${dn.length} · ${t.desc} downstream)</span></div>` +
              `<div class="ns-drawer-links">${dn.map(v => `<button type="button" class="dn" data-jump-thm="${v}" title="${esc(thms[v].t)}">${esc(thms[v].d.split('.').slice(-1)[0])}</button>`).join('')}</div>` : '') +
            sec.declsHtml + sec.importsHtml +
          `</div>`;
      } else if (S.selType === 'dir' && S.selDir >= 0) {
        const ci = S.selDir, cl = clusters[ci], tb = terrs[cl[1]];
        const children = clChildren[ci];
        const pct = ((cl[2] / NF) * 100).toFixed(cl[2] >= 20 ? 1 : 2);
        const hosted = [];
        for (let i = 0; i < NC; i++) if (mask.litCl[i]) for (const ti of clToThms[i]) hosted.push(ti);
        const ghUrl = cl[8] ? `${GH_TREE}/${cl[8]}` : GH_TREE;
        drawerEl.innerHTML =
          drawerHeaderHtml(cl[7]) +
          `<div class="ns-drawer-scroll">` +
            `<div class="ns-drawer-meta">` +
              `<span class="ns-tag amber">${num(cl[2])} .lean files</span>` +
              `<span class="ns-tag">${num(cl[4])} lines</span>` +
              `<span class="ns-tag">${pct}% of repo</span>` +
              `<span class="ns-tag">${esc(tb.short)}</span>` +
            `</div>` +
            `<p><code>${fmtPath(cl[8] || 'lean/')}</code> · <strong>${num(cl[2])}</strong> Lean modules across <strong>${num(cl[4])}</strong> lines of proof code.</p>` +
            (children.length
              ? `<div class="ns-drawer-sec"><span>Sub-families (${children.length})</span></div>` +
                `<div class="ns-drawer-links">${children.slice(0, 14).map(ch => `<button type="button" class="up" data-jump-dir="${ch}">${esc(clusters[ch][7])} (${clusters[ch][2]})</button>`).join('')}</div>`
              : '') +
            (hosted.length
              ? `<div class="ns-drawer-sec"><span>Verified spine declarations (${hosted.length})</span></div>` +
                `<div class="ns-drawer-links">${hosted.slice(0, 14).map(ti => `<button type="button" class="dn" data-jump-thm="${ti}">${esc(thms[ti].d.split('.').slice(-1)[0])}</button>`).join('')}</div>`
              : '') +
            `<div class="ns-drawer-sec"><span data-file-count>${num(cl[2])} .lean proofs</span></div>` +
            `<input type="search" class="ns-dir-filter" data-dir-filter value="${esc(S.dirFilter)}" placeholder="Filter ${num(cl[2])} .lean proofs…">` +
            `<div class="ns-file-list" data-file-list></div>` +
            `<a class="ns-drawer-gh" href="${esc(ghUrl)}" target="_blank" rel="noopener">Browse on GitHub ↗</a>` +
          `</div>`;
        renderClusterFileList(ci);
      }

      if (S.selLine > 0) {
        const box = $('[data-proof-box]', drawerEl);
        const target = box ? $(`[data-ln="${S.selLine}"]`, box) : null;
        if (box && target) box.scrollTop = Math.max(0, target.offsetTop - 22);
      }
    }

    // --------------------------------------------------------- master render
    // Two-layer architecture: static scene cached into sceneCanvas (batched draw calls + CSR spatial grid +
    // zero-alloc label boxes), while dynamic photons, pulsing reticles & 3-line point cards draw on top in < 0.2ms!
    let view = { w: 800, h: 600, k: 0.4, ox: 400, oy: 300 };
    let lastZoomTxt = '';

    function drawFileRelations(rc, fi, srcX, srcY, k, ox, oy, T, includeCallers, photonsOut, opacityScale) {
      const imps = files[fi][7];
      if (imps.length) {
        rc.beginPath();
        for (let i = 0; i < imps.length && i < 28; i++) {
          const g = files[imps[i]], ax = g[5] * k + ox, ay = g[6] * k + oy;
          const mx = (ax + srcX) * 0.5 + (ox - (ax + srcX) * 0.5) * 0.20;
          const my = (ay + srcY) * 0.5 + (oy - (ay + srcY) * 0.5) * 0.20;
          rc.moveTo(ax, ay); rc.quadraticCurveTo(mx, my, srcX, srcY);
          if (photonsOut) photonsOut.push([ax, ay, mx, my, srcX, srcY, 0]);
        }
        rc.strokeStyle = alpha(T.amber, (T.dark ? 0.20 : 0.14) * opacityScale); rc.lineWidth = 3.8; rc.stroke();
        rc.strokeStyle = alpha(T.amber, 0.86 * opacityScale); rc.lineWidth = 1.25; rc.stroke();
        rc.beginPath();
        for (let i = 0; i < imps.length && i < 28; i++) {
          const g = files[imps[i]], ax = g[5] * k + ox, ay = g[6] * k + oy;
          rc.moveTo(ax + 3.8, ay); rc.arc(ax, ay, 3.8, 0, Math.PI * 2);
        }
        rc.fillStyle = alpha(T.amber, opacityScale); rc.fill();
        rc.strokeStyle = T.bg; rc.lineWidth = 1.1; rc.stroke();
      }
      if (includeCallers) {
        const callers = fileCallers[fi];
        if (callers.length) {
          rc.beginPath();
          for (let i = 0; i < callers.length && i < 22; i++) {
            const g = files[callers[i]], bx0 = g[5] * k + ox, by0 = g[6] * k + oy;
            const mx = (srcX + bx0) * 0.5 + (ox - (srcX + bx0) * 0.5) * 0.20;
            const my = (srcY + by0) * 0.5 + (oy - (srcY + by0) * 0.5) * 0.20;
            rc.moveTo(srcX, srcY); rc.quadraticCurveTo(mx, my, bx0, by0);
            if (photonsOut) photonsOut.push([srcX, srcY, mx, my, bx0, by0, 1]);
          }
          rc.strokeStyle = alpha(T.blue, (T.dark ? 0.18 : 0.13) * opacityScale); rc.lineWidth = 3.6; rc.stroke();
          rc.strokeStyle = alpha(T.blue, 0.82 * opacityScale); rc.lineWidth = 1.2; rc.stroke();
          rc.beginPath();
          for (let i = 0; i < callers.length && i < 22; i++) {
            const g = files[callers[i]], bx0 = g[5] * k + ox, by0 = g[6] * k + oy;
            rc.moveTo(bx0 + 3.6, by0); rc.arc(bx0, by0, 3.6, 0, Math.PI * 2);
          }
          rc.fillStyle = alpha(T.blue, opacityScale); rc.fill();
          rc.strokeStyle = T.bg; rc.lineWidth = 1.1; rc.stroke();
        }
      }
    }

    function renderStaticScene(sc, w, H, k, ox, oy, T, relZoom, cas, casActive, waveR, waveH, hasThmSel, hasDirSel, hasFileSel) {
      sc.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
      const toSX = x => x * k + ox;
      const toSY = y => y * k + oy;

      // ---- 0. Deep radial cosmos backdrop
      sc.fillStyle = T.bg;
      sc.fillRect(0, 0, w, H);
      const cx0 = ox, cy0 = oy;
      const bgGlow = sc.createRadialGradient(cx0, cy0, 8 * k, cx0, cy0, 760 * k);
      bgGlow.addColorStop(0, alpha(T.blue, T.dark ? 0.11 : 0.05));
      bgGlow.addColorStop(0.45, alpha(T.blue, T.dark ? 0.03 : 0.014));
      bgGlow.addColorStop(1, alpha(T.blue, 0));
      sc.fillStyle = bgGlow;
      sc.fillRect(0, 0, w, H);

      const { ancThm, descThm, litFile } = mask;

      let placedN = 0;
      function tryPlace(x0, y0, x1, y1) {
        if (placedN >= 256 || x1 < 4 || x0 > w - 4 || y1 < 34 || y0 > H - 40) return false;
        for (let i = 0; i < placedN; i++) {
          const o = i << 2;
          if (x0 < placedBuf[o + 2] + 3 && x1 > placedBuf[o] - 3 && y0 < placedBuf[o + 3] + 2 && y1 > placedBuf[o + 1] - 2) return false;
        }
        const o = placedN << 2;
        placedBuf[o] = x0; placedBuf[o + 1] = y0; placedBuf[o + 2] = x1; placedBuf[o + 3] = y1;
        placedN++;
        return true;
      }

      // ---- 1. Swiss Astronomical Astrolabe Rings, 72 Degree Ticks & 12 Sector Arcs
      const rings = [
        [38, 0.24, null],
        [128, 0.10, [2, 4]],
        [236, 0.08, [2, 5]],
        [WRLD.rCore, 0.24, [3, 4]],
        [WRLD.rIn - 6, 0.16, null],
        [WRLD.rOut + 14, 0.22, null],
      ];
      sc.lineWidth = 0.85;
      for (let ri = 0; ri < rings.length; ri++) {
        const [rr, op, dash] = rings[ri];
        const rk = rr * k;
        if (cx0 + rk < -10 || cx0 - rk > w + 10 || cy0 + rk < -10 || cy0 - rk > H + 10) continue;
        sc.save();
        if (dash) sc.setLineDash(dash);
        sc.strokeStyle = alpha(T.fg3, T.dark ? op : op * 0.9);
        sc.beginPath(); sc.arc(cx0, cy0, rk, 0, Math.PI * 2); sc.stroke();
        sc.restore();
      }

      if (k < 2.2) {
        sc.beginPath();
        const tickR0 = (WRLD.rOut + 14) * k;
        const tickScale = clamp(k / 0.4, 0.7, 1.4);
        for (let deg = 0; deg < 360; deg += 5) {
          const a = (deg * Math.PI) / 180;
          const ca = Math.cos(a), sa = Math.sin(a);
          const len = (deg % 30 === 0 ? 7 : 3.5) * tickScale;
          sc.moveTo(cx0 + tickR0 * ca, cy0 + tickR0 * sa);
          sc.lineTo(cx0 + (tickR0 + len) * ca, cy0 + (tickR0 + len) * sa);
        }
        sc.strokeStyle = alpha(T.fg3, T.dark ? 0.24 : 0.22);
        sc.lineWidth = 0.75;
        sc.stroke();
      }

      if (k > 0.34 && k < 3.2) {
        sc.font = `600 8px ${T.mono}`;
        sc.textAlign = 'center';
        const moatR = (WRLD.rCore + 12) * k;
        const whispers = [
          [-0.42, -0.906, 'CELL & COERCIVE SUPPLY', T.amber],
          [0.95, 0.30, 'BLOW-UP ON R³ & T³', T.good],
          [-0.55, 0.835, 'CERTIFICATE & FIXED POINT', T.blue],
        ];
        for (let i = 0; i < 3; i++) {
          const [ca, sa, txt, col] = whispers[i];
          const lx = cx0 + moatR * ca, ly = cy0 + moatR * sa;
          if (lx > 20 && lx < w - 20 && ly > 36 && ly < H - 44) {
            sc.fillStyle = alpha(col, T.dark ? 0.56 : 0.62);
            sc.fillText(txt, lx, ly + 3);
          }
        }
      }

      const rInK = (WRLD.rIn - 6) * k, rOutK = (WRLD.rOut + 14) * k, rArcK = (WRLD.rOut + 18) * k;
      for (let ti = 0; ti < terrs.length; ti++) {
        const tb = terrs[ti], tm = terrMid[ti], col = terrCols[ti];
        const isSelTerr = (hasDirSel && clusters[S.selDir][1] === ti) || (hasFileSel && fileTerr[S.selFile] === ti);
        const isHovTerr = S.hovTerr === ti;
        sc.beginPath();
        sc.arc(cx0, cy0, rOutK, tb.a0, tb.a1);
        sc.arc(cx0, cy0, rInK, tb.a1, tb.a0, true);
        sc.closePath();
        sc.fillStyle = alpha(col, isSelTerr || isHovTerr ? (T.dark ? 0.095 : 0.068) : (T.dark ? 0.026 : 0.020));
        sc.fill();

        sc.beginPath();
        sc.arc(cx0, cy0, rArcK, tb.a0, tb.a1);
        sc.strokeStyle = alpha(col, isSelTerr || isHovTerr ? 1.0 : (hasDirSel ? 0.26 : 0.76));
        sc.lineWidth = isSelTerr || isHovTerr ? 3.5 : 2.2;
        sc.stroke();

        sc.beginPath();
        sc.moveTo(cx0 + rInK * tm.ca0, cy0 + rInK * tm.sa0);
        sc.lineTo(cx0 + rOutK * tm.ca0, cy0 + rOutK * tm.sa0);
        sc.strokeStyle = alpha(T.line2, T.dark ? 0.42 : 0.52);
        sc.lineWidth = 0.75;
        sc.stroke();
      }

      // ---- 2. TWO-LAYER ASTROPHOTOGRAPHY + CSR-CULLED BATCHED LIVE VECTOR STARS (~14 draw calls total!)
      const bx = toSX(-BAKE_R), by = toSY(-BAKE_R), bw = 2 * BAKE_R * k;
      sc.save();
      sc.globalAlpha = hasDirSel ? 0.26 : hasFileSel ? 0.40 : 1.0;
      sc.drawImage(nebCanvas, bx, by, bw, bw);
      sc.restore();

      const wx0 = (0 - ox) / k - 14, wx1 = (w - ox) / k + 14;
      const wy0 = (0 - oy) / k - 14, wy1 = (H - oy) / k + 14;
      const gx0 = clamp(((wx0 - FGRID_MIN) * FGRID_INV) | 0, 0, FGRID_N - 1);
      const gx1 = clamp(((wx1 - FGRID_MIN) * FGRID_INV) | 0, 0, FGRID_N - 1);
      const gy0 = clamp(((wy0 - FGRID_MIN) * FGRID_INV) | 0, 0, FGRID_N - 1);
      const gy1 = clamp(((wy1 - FGRID_MIN) * FGRID_INV) | 0, 0, FGRID_N - 1);

      if (k < 1.15 && !hasDirSel && !hasFileSel) {
        sc.save();
        sc.globalAlpha = casActive && cas < 0.45 ? 0.80 : 1.0;
        sc.drawImage(starCanvas, bx, by, bw, bw);
        sc.restore();
      } else {
        sc.save();
        sc.globalAlpha = hasDirSel ? 0.22 : hasFileSel ? 0.30 : 0.42;
        sc.drawImage(starCanvas, bx, by, bw, bw);
        sc.restore();

        // Bucket visible stars from CSR grid by territory color -> 12 batched fill() calls instead of 2,270!
        for (let ti = 0; ti < terrs.length; ti++) terrStarIdx[ti].length = 0;
        const dimStars = [], impStars = [], priStars = [];
        const hasFilter = hasDirSel || hasFileSel;
        for (let gy = gy0; gy <= gy1; gy++) {
          const row = gy * FGRID_N;
          for (let gx = gx0; gx <= gx1; gx++) {
            const c = row + gx;
            for (let p = fGridOff[c], e = fGridOff[c + 1]; p < e; p++) {
              const i = fGridIds[p], lf = litFile[i];
              if (hasFilter && !lf) {
                if (k >= 1.15) dimStars.push(i);
                continue;
              }
              if (lf === 2) priStars.push(i);
              else if (lf === 3) impStars.push(i);
              else terrStarIdx[fileTerr[i]].push(i);
            }
          }
        }
        const starScale = clamp(Math.pow(k / 1.15, 0.38), 0.78, 2.05);
        if (dimStars.length) {
          sc.beginPath();
          for (let j = 0; j < dimStars.length; j++) {
            const i = dimStars[j], f = files[i], sx = f[5] * k + ox, sy = f[6] * k + oy, r = fileRad[i] * starScale * 0.82;
            sc.moveTo(sx + r, sy); sc.arc(sx, sy, r, 0, Math.PI * 2);
          }
          sc.fillStyle = alpha(T.fg3, 0.22);
          sc.fill();
        }
        for (let ti = 0; ti < terrs.length; ti++) {
          const arr = terrStarIdx[ti];
          if (!arr.length) continue;
          sc.beginPath();
          for (let j = 0; j < arr.length; j++) {
            const i = arr[j], f = files[i], sx = f[5] * k + ox, sy = f[6] * k + oy;
            const r = fileRad[i] * starScale * (litFile[i] ? 1.15 : 0.92);
            sc.moveTo(sx + r, sy); sc.arc(sx, sy, r, 0, Math.PI * 2);
          }
          sc.fillStyle = alpha(terrCols[ti], T.dark ? 0.92 : 0.84);
          sc.fill();
        }
        if (impStars.length) {
          sc.beginPath();
          for (let j = 0; j < impStars.length; j++) {
            const i = impStars[j], f = files[i], sx = f[5] * k + ox, sy = f[6] * k + oy, r = fileRad[i] * starScale * 1.2;
            sc.moveTo(sx + r, sy); sc.arc(sx, sy, r, 0, Math.PI * 2);
          }
          sc.fillStyle = T.amber; sc.fill();
        }
        if (priStars.length) {
          sc.beginPath();
          for (let j = 0; j < priStars.length; j++) {
            const i = priStars[j], f = files[i], sx = f[5] * k + ox, sy = f[6] * k + oy, r = fileRad[i] * starScale * 1.55;
            sc.moveTo(sx + r, sy); sc.arc(sx, sy, r, 0, Math.PI * 2);
          }
          sc.fillStyle = T.blue; sc.fill();
        }
        // Bright crisp hot cores at deep zoom so every single file star reads like a distinct data point
        if (T.dark && k >= 1.65) {
          sc.beginPath();
          for (let ti = 0; ti < terrs.length; ti++) {
            const arr = terrStarIdx[ti];
            for (let j = 0; j < arr.length; j++) {
              const i = arr[j], f = files[i], sx = f[5] * k + ox, sy = f[6] * k + oy, r = Math.max(0.9, fileRad[i] * starScale * 0.36);
              sc.moveTo(sx + r, sy); sc.arc(sx, sy, r, 0, Math.PI * 2);
            }
          }
          sc.fillStyle = 'rgba(255,255,255,0.68)';
          sc.fill();
        }
      }

      // ---- 3. Subtle Semantic Cluster Branches
      const treeDim = hasDirSel || hasFileSel ? 0.18 : 0.48;
      for (let ti = 0; ti < terrs.length; ti++) {
        const col = terrCols[ti], list = clByTerr[ti];
        sc.beginPath();
        for (let j = 0; j < list.length; j++) {
          const i = list[j], c = clusters[i], pi = c[0];
          if (pi < 0) continue;
          const p = clusters[pi];
          sc.moveTo(p[5] * k + ox, p[6] * k + oy);
          sc.lineTo(c[5] * k + ox, c[6] * k + oy);
        }
        sc.strokeStyle = alpha(col, (T.dark ? 0.22 : 0.16) * treeDim);
        sc.lineWidth = 0.75;
        sc.stroke();
      }

      // ---- 4. Luminous Host Bridge Fibers (116 Spine Theorems <-> 2,270-Star Ring)
      const casBridgeGlow = casActive ? Math.max(0, 1 - Math.abs(cas - 0.39) * 5.2) : 0;
      sc.beginPath();
      for (let i = 0; i < NT; i++) {
        const t = thms[i];
        if (t.fi < 0) continue;
        const onCone = (hasThmSel && (i === S.selThm || ancThm[i] || descThm[i])) || ((hasDirSel || hasFileSel) && descThm[i]);
        if (onCone && !casActive) continue;
        const f = files[t.fi];
        const ax = f[5] * k + ox, ay = f[6] * k + oy, bx0 = t.x * k + ox, by0 = t.y * k + oy;
        const mx = (ax + bx0) * 0.5 + (cx0 - (ax + bx0) * 0.5) * 0.24;
        const my = (ay + by0) * 0.5 + (cy0 - (ay + by0) * 0.5) * 0.24;
        sc.moveTo(ax, ay); sc.quadraticCurveTo(mx, my, bx0, by0);
      }
      sc.strokeStyle = casBridgeGlow > 0.05
        ? alpha(T.amber, 0.10 + casBridgeGlow * 0.55)
        : alpha(T.fg3, T.dark ? 0.085 : 0.068);
      sc.lineWidth = 0.65 + casBridgeGlow * 1.1;
      sc.stroke();

      if (!casActive) {
        for (let i = 0; i < NT; i++) {
          const t = thms[i];
          if (t.fi < 0) continue;
          const isPrimary = hasThmSel && i === S.selThm;
          const isAnc = hasThmSel && ancThm[i];
          const isDesc = (hasThmSel || hasDirSel || hasFileSel) && descThm[i];
          if (!isPrimary && !isAnc && !isDesc) continue;
          const f = files[t.fi];
          const ax = f[5] * k + ox, ay = f[6] * k + oy, bx0 = t.x * k + ox, by0 = t.y * k + oy;
          const mx = (ax + bx0) * 0.5 + (cx0 - (ax + bx0) * 0.5) * 0.24;
          const my = (ay + by0) * 0.5 + (cy0 - (ay + by0) * 0.5) * 0.24;
          const col = isPrimary ? T.blue : isAnc ? T.amber : T.blue;
          sc.save();
          if (!isPrimary) sc.setLineDash([2.5, 3]);
          sc.beginPath(); sc.moveTo(ax, ay); sc.quadraticCurveTo(mx, my, bx0, by0);
          sc.strokeStyle = alpha(col, isPrimary ? 0.78 : 0.26);
          sc.lineWidth = isPrimary ? 1.7 : 0.9;
          sc.stroke(); sc.restore();
          sc.beginPath(); sc.arc(ax, ay, isPrimary ? 5.0 : 3.0, 0, Math.PI * 2);
          sc.fillStyle = col; sc.fill(); sc.strokeStyle = T.bg; sc.lineWidth = 1.2; sc.stroke();
        }
      }

      // ---- 4B. LIVE BIDIRECTIONAL IMPORT (AMBER) & CALLER (BLUE) ARCS FOR ACTIVE SELECTION
      const photons = [];
      if (!casActive && (hasFileSel || (hasThmSel && S.drawerOpen && thms[S.selThm].fi >= 0))) {
        const fi = hasFileSel ? S.selFile : thms[S.selThm].fi;
        const srcX = hasFileSel ? toSX(files[fi][5]) : toSX(thms[S.selThm].x);
        const srcY = hasFileSel ? toSY(files[fi][6]) : toSY(thms[S.selThm].y);
        drawFileRelations(sc, fi, srcX, srcY, k, ox, oy, T, hasFileSel, photons, 1.0);
      }

      // ---- 5. All 265 Real Spine Dependency Arcs (BATCHED into ~3 GPU stroke calls!)
      if (casActive) {
        for (let ei = 0; ei < edges.length; ei++) {
          const [u, v] = edges[ei], a = thms[u], b = thms[v];
          const ax = a.x * k + ox, ay = a.y * k + oy, bx0 = b.x * k + ox, by0 = b.y * k + oy;
          if ((ax < -40 && bx0 < -40) || (ax > w + 40 && bx0 > w + 40) || (ay < -40 && by0 < -40) || (ay > H + 40 && by0 > H + 40)) continue;
          const mx = (ax + bx0) * 0.5 + (cx0 - (ax + bx0) * 0.5) * 0.26;
          const my = (ay + by0) * 0.5 + (cy0 - (ay + by0) * 0.5) * 0.26;
          const lit = a.h >= waveH - 0.5;
          const fresh = Math.max(0, 1 - Math.abs(a.h - waveH) * 0.55);
          if (lit) {
            const col = fresh > 0.3 ? T.blue : T.amber;
            sc.beginPath(); sc.moveTo(ax, ay); sc.quadraticCurveTo(mx, my, bx0, by0);
            sc.strokeStyle = alpha(col, 0.14 + fresh * 0.26); sc.lineWidth = 4.0 + fresh * 2; sc.stroke();
            sc.strokeStyle = alpha(col, 0.72 + fresh * 0.28); sc.lineWidth = 1.45 + fresh * 0.65; sc.stroke();
            if (fresh > 0.15) photons.push([ax, ay, mx, my, bx0, by0, fresh > 0.3 ? 1 : 0]);
          } else {
            sc.beginPath(); sc.moveTo(ax, ay); sc.quadraticCurveTo(mx, my, bx0, by0);
            sc.strokeStyle = alpha(T.fg3, 0.11); sc.lineWidth = 0.7; sc.stroke();
          }
        }
      } else {
        const upArcs = [], dnArcs = [];
        sc.beginPath();
        for (let ei = 0; ei < edges.length; ei++) {
          const [u, v] = edges[ei], a = thms[u], b = thms[v];
          const ax = a.x * k + ox, ay = a.y * k + oy, bx0 = b.x * k + ox, by0 = b.y * k + oy;
          if ((ax < -40 && bx0 < -40) || (ax > w + 40 && bx0 > w + 40) || (ay < -40 && by0 < -40) || (ay > H + 40 && by0 > H + 40)) continue;
          const mx = (ax + bx0) * 0.5 + (cx0 - (ax + bx0) * 0.5) * 0.26;
          const my = (ay + by0) * 0.5 + (cy0 - (ay + by0) * 0.5) * 0.26;
          const isUp = hasThmSel && ((v === S.selThm && ancThm[u]) || (ancThm[v] && ancThm[u]));
          const isDn = (hasThmSel && ((u === S.selThm && descThm[v]) || (descThm[u] && descThm[v]))) ||
                       ((hasDirSel || hasFileSel) && descThm[u] && descThm[v]);
          if (isUp) {
            upArcs.push(ax, ay, mx, my, bx0, by0);
            if (ei % 2 === 0) photons.push([ax, ay, mx, my, bx0, by0, 0]);
          } else if (isDn) {
            dnArcs.push(ax, ay, mx, my, bx0, by0);
            photons.push([ax, ay, mx, my, bx0, by0, 1]);
          } else {
            sc.moveTo(ax, ay); sc.quadraticCurveTo(mx, my, bx0, by0);
          }
        }
        sc.strokeStyle = alpha(T.fg3, T.dark ? 0.16 : 0.13); sc.lineWidth = 0.75; sc.stroke();

        const strokeBatch = (arr, col, glowA, coreA, glowW, coreW) => {
          if (!arr.length) return;
          sc.beginPath();
          for (let i = 0; i < arr.length; i += 6) {
            sc.moveTo(arr[i], arr[i + 1]); sc.quadraticCurveTo(arr[i + 2], arr[i + 3], arr[i + 4], arr[i + 5]);
          }
          if (glowW > 0) { sc.strokeStyle = alpha(col, glowA); sc.lineWidth = glowW; sc.stroke(); }
          sc.strokeStyle = alpha(col, coreA); sc.lineWidth = coreW; sc.stroke();
        };
        strokeBatch(upArcs, T.amber, T.dark ? 0.15 : 0.11, 0.85, 4.0, 1.45);
        strokeBatch(dnArcs, T.blue, T.dark ? 0.15 : 0.11, 0.85, 4.0, 1.45);
      }

      cachedPhotons = photons;
      S.lastPhotons = photons.length;

      // ---- 6. All 116 Verified Spine Declarations + Blazing Solution.lean Core Singularity
      const thmScale = clamp(Math.pow(k / 0.40, 0.30), 0.84, 1.75);
      for (let i = 0; i < NT; i++) {
        const t = thms[i];
        const sx = t.x * k + ox, sy = t.y * k + oy;
        if (sx < -24 || sx > w + 24 || sy < -24 || sy > H + 24) continue;
        const isMain = t.id === 'sol-both', isExp = t.k === 'export';
        const isSel = !casActive && hasThmSel && i === S.selThm;
        const isAnc = !casActive && hasThmSel && ancThm[i];
        const isDesc = !casActive && (hasThmSel || hasDirSel || hasFileSel) && descThm[i];
        const casLit = casActive && t.h >= waveH - 0.5;
        const casPeak = casActive ? Math.max(0, 1 - Math.abs(t.h - waveH) * 0.65) : 0;
        const onCone = isSel || isAnc || isDesc || casLit;
        const col = isMain || isExp ? T.blue : casPeak > 0.35 ? T.blue : isSel ? T.blue : (isAnc || casLit) ? T.amber : isDesc ? T.blue : stratColMap[t.s] || T.fg2;
        const r = (isMain ? 8.5 : isExp ? 5.2 : isSel ? 6.4 : casPeak > 0.35 ? 5.8 : onCone ? 4.3 : 3.3) * thmScale;

        if (isMain) {
          const boost = casActive && cas > 0.88 ? 1 + (cas - 0.88) * 10 : 1;
          const corona = sc.createRadialGradient(sx, sy, 2, sx, sy, r * 4.8 * Math.min(1.8, boost));
          corona.addColorStop(0, alpha(T.blue, T.dark ? 0.70 : 0.45));
          corona.addColorStop(0.4, alpha(T.blue, T.dark ? 0.24 : 0.14));
          corona.addColorStop(1, alpha(T.blue, 0));
          sc.fillStyle = corona; sc.beginPath(); sc.arc(sx, sy, r * 4.8 * Math.min(1.8, boost), 0, Math.PI * 2); sc.fill();
        } else if (isSel || isExp || casPeak > 0.35) {
          sc.fillStyle = alpha(col, 0.22);
          sc.beginPath(); sc.arc(sx, sy, r * 2.4, 0, Math.PI * 2); sc.fill();
        }

        sc.beginPath(); sc.arc(sx, sy, r, 0, Math.PI * 2);
        sc.fillStyle = isMain ? (T.dark ? '#ffffff' : T.blue) : (isSel || isExp || onCone ? col : T.bg);
        sc.fill();
        sc.lineWidth = isMain ? 2.5 : isSel ? 2.0 : onCone ? 1.3 : 1.1;
        sc.strokeStyle = isMain ? T.blue : (isSel || isExp || onCone ? T.bg : alpha(col, hasThmSel || hasDirSel || hasFileSel ? 0.40 : 0.84));
        sc.stroke();
      }

      // ---- 6B. Cinematic Cascade Wavefront Ring & Dual Q.E.D. Shockwave
      if (casActive) {
        if (cas < 0.90 && waveR > 10) {
          const wr = waveR * k;
          const r0 = Math.max(0, wr - 22), r1 = wr + 22;
          const peak = clamp((wr - r0) / Math.max(1, r1 - r0), 0.05, 0.95);
          const waveCol = cas < 0.42 ? T.amber : T.blue;
          const wg = sc.createRadialGradient(cx0, cy0, r0, cx0, cy0, r1);
          wg.addColorStop(0, alpha(waveCol, 0));
          wg.addColorStop(peak, alpha(waveCol, T.dark ? 0.48 : 0.36));
          wg.addColorStop(1, alpha(waveCol, 0));
          sc.strokeStyle = wg; sc.lineWidth = 26;
          sc.beginPath(); sc.arc(cx0, cy0, wr, 0, Math.PI * 2); sc.stroke();
          sc.strokeStyle = alpha(T.dark ? '#ffffff' : waveCol, 0.88);
          sc.lineWidth = 1.6;
          sc.beginPath(); sc.arc(cx0, cy0, wr, 0, Math.PI * 2); sc.stroke();
        }
        if (cas >= 0.86) {
          const p = clamp((cas - 0.86) / 0.14, 0, 1);
          const shockR = (14 + p * 360) * k;
          const echoR = (10 + Math.max(0, p - 0.18) * 260) * k;
          sc.strokeStyle = alpha(T.blue, (1 - p) * 0.92);
          sc.lineWidth = 3.2 * (1 - p) + 0.9;
          sc.beginPath(); sc.arc(cx0, cy0, shockR, 0, Math.PI * 2); sc.stroke();
          if (p > 0.18) {
            sc.strokeStyle = alpha(T.amber, (1 - p) * 0.65);
            sc.lineWidth = 1.6 * (1 - p) + 0.5;
            sc.beginPath(); sc.arc(cx0, cy0, echoR, 0, Math.PI * 2); sc.stroke();
          }
          haloText(sc, 'Q.E.D. (conditional) · 6 comparators · 3 axioms', cx0, cy0 + 28 * thmScale, T.blue, T.bg, 'center', `700 10.5px ${T.mono}`);
        }
      }

      // ---- 7. Crisp Collision-Free Labels (zero-allocation placedBuf + CSR per-star labels!)
      if (hasFileSel) {
        const f = files[S.selFile], sx = toSX(f[5]), sy = toSY(f[6]);
        const lbl = `${fileStem(S.selFile)}.lean`, fnt = `700 10.5px ${T.mono}`, tw = measureW(fnt, lbl);
        tryPlace(sx - tw / 2, sy - 24, sx + tw / 2, sy - 10);
        tryPlace(sx - 18, sy - 7, sx + 18, sy + 18); // reserve glowing reticle space below label
        haloText(sc, lbl, sx, sy - 14, T.fg, T.bg, 'center', fnt);
        const impFnt = `600 8.8px ${T.mono}`;
        for (let i = 0; i < f[7].length && i < 8; i++) {
          const g = files[f[7][i]], ix = toSX(g[5]), iy = toSY(g[6]);
          const ilbl = fileStem(f[7][i]), itw = measureW(impFnt, ilbl);
          if (tryPlace(ix - itw / 2, iy + 6, ix + itw / 2, iy + 17)) {
            haloText(sc, ilbl, ix, iy + 15, T.amber, T.bg, 'center', impFnt);
          }
        }
      } else if (hasThmSel) {
        const t = thms[S.selThm], sx = toSX(t.x), sy = toSY(t.y);
        const lbl = t.id === 'sol-both' ? 'Solution.lean · 6 comparators' : (LANDMARK_THMS.get(t.id) || t.d.split('.').slice(-1)[0]);
        const fnt = `700 11px ${T.sans}`, tw = measureW(fnt, lbl);
        const ly = t.id === 'sol-both' ? sy - 16 : sy - 11;
        tryPlace(sx - tw / 2, ly - 11, sx + tw / 2, ly + 2);
        haloText(sc, lbl, sx, ly, T.fg, T.bg, 'center', fnt);
      } else if (hasDirSel) {
        const cl = clusters[S.selDir], sx = toSX(cl[5]), sy = toSY(cl[6]);
        const lbl = `${cl[7]} (${num(cl[2])})`, fnt = `700 11px ${T.sans}`, tw = measureW(fnt, lbl);
        tryPlace(sx - tw / 2, sy - 20, sx + tw / 2, sy - 7);
        haloText(sc, lbl, sx, sy - 10, T.fg, T.bg, 'center', fnt);
      }

      // Outer 12 Territory Labels (edge-clamped & compact on narrow phones!)
      const narrowMob = w < 520;
      const compactRim = w < 640;
      const rimR = (WRLD.rOut + (narrowMob ? 15 : 28)) * k;
      const tFontPx = clamp((narrowMob ? 8.6 : compactRim ? 8.8 : 9.6) * Math.pow(k / 0.40, 0.2), 8.2, 12.2);
      const tFnt = `700 ${tFontPx.toFixed(1)}px ${T.sans}`;
      for (let ti = 0; ti < terrs.length; ti++) {
        const tm = terrMid[ti], col = terrCols[ti];
        const rx = cx0 + rimR * tm.ca, ly = cy0 + rimR * tm.sa;
        const fullLbl = (narrowMob && relZoom < 1.35) ? tm.miniLbl : compactRim ? tm.shortLbl : tm.fullLbl;
        const tw = measureW(tFnt, fullLbl);
        const rawX0 = tm.rightSide ? rx : rx - tw;
        const bx0 = narrowMob ? clamp(rawX0, 6, Math.max(6, w - 6 - tw)) : rawX0;
        if (tryPlace(bx0, ly - tFontPx, bx0 + tw, ly + 3)) {
          haloText(sc, fullLbl, narrowMob ? bx0 : rx, ly + 3, alpha(col, T.dark ? 0.96 : 0.92), T.bg, narrowMob ? 'left' : (tm.rightSide ? 'left' : 'right'), tFnt);
        }
      }

      // Top Prefix-Family Clusters inside the outer ring
      const mFnt = `600 ${narrowMob ? 8.4 : 8.8}px ${T.mono}`;
      const maxMega = narrowMob && relZoom < 1.25 ? 3 : (k < 0.52 ? 6 : megaLabels.length);
      for (let m = 0; m < megaLabels.length && m < maxMega; m++) {
        const ml = megaLabels[m];
        const sx = ml.x * k + ox, sy = ml.y * k + oy;
        const lbl = `${ml.label} (${ml.files})`;
        const tw = measureW(mFnt, lbl);
        const inwardRight = sx < cx0 - 25;
        const lx = inwardRight ? sx + 10 : sx - 10;
        const bx0 = inwardRight ? lx : lx - tw;
        if (tryPlace(bx0, sy - 6, bx0 + tw, sy + 6)) {
          haloText(sc, lbl, lx, sy + 3, alpha(T.fg, T.dark ? 0.88 : 0.82), T.bg, inwardRight ? 'left' : 'right', mFnt);
        }
      }

      // Landmark theorems
      for (const [id, lbl] of LANDMARK_THMS) {
        const idx = thmById.get(id);
        if (idx === undefined || (hasThmSel && idx === S.selThm)) continue;
        const t = thms[idx], sx = t.x * k + ox, sy = t.y * k + oy;
        const onCone = (hasThmSel && (ancThm[idx] || descThm[idx])) || ((hasDirSel || hasFileSel) && descThm[idx]);
        const fnt = `${id === 'sol-both' || onCone ? '600' : '500'} ${id === 'sol-both' ? 10.5 : 9.2}px ${T.sans}`;
        const tw = measureW(fnt, lbl);
        const ly = sy + 14;
        if (tryPlace(sx - tw / 2, ly - 10, sx + tw / 2, ly + 2)) {
          haloText(sc, lbl, sx, ly, id === 'sol-both' ? T.blue : onCone ? T.fg2 : alpha(T.fg3, 0.82), T.bg, 'center', fnt);
        }
      }

      // Deep-zoom semantic LOD labels (spine theorems + EVERY visible .lean star via CSR spatial grid!)
      if (k > 0.78) {
        const lodFnt = `500 9.2px ${T.sans}`;
        for (let i = 0; i < NT; i++) {
          if (hasThmSel && i === S.selThm) continue;
          const t = thms[i], sx = t.x * k + ox, sy = t.y * k + oy;
          if (sx < 8 || sx > w - 8 || sy < 30 || sy > H - 40) continue;
          const lbl = t.d.split('.').slice(-1)[0], tw = measureW(lodFnt, lbl);
          if (tryPlace(sx - tw / 2, sy + 5, sx + tw / 2, sy + 16)) {
            haloText(sc, lbl, sx, sy + 14, T.fg2, T.bg, 'center', lodFnt);
          }
        }
      }
      if (k >= 1.15) {
        const fFnt = `500 8.6px ${T.mono}`;
        const showLines = k >= 1.9;
        const minLines = k >= 2.0 ? 0 : k >= 1.5 ? 120 : 280;
        const cap = k >= 2.6 ? 110 : 58;
        let shown = 0;
        for (let gy = gy0; gy <= gy1 && shown < cap; gy++) {
          const row = gy * FGRID_N;
          for (let gx = gx0; gx <= gx1 && shown < cap; gx++) {
            const c = row + gx;
            for (let p = fGridOff[c], e = fGridOff[c + 1]; p < e && shown < cap; p++) {
              const i = fGridIds[p];
              if (hasFileSel && i === S.selFile) continue;
              const f = files[i];
              if (f[2] < minLines && !litFile[i]) continue;
              const sx = f[5] * k + ox, sy = f[6] * k + oy;
              if (sx < 14 || sx > w - 14 || sy < 34 || sy > H - 44) continue;
              const stem = fileStem(i);
              const shortStem = stem.length > 26 ? stem.slice(0, 24) + '…' : stem;
              const lbl = showLines ? `${shortStem} · ${f[2]}L` : shortStem;
              const tw = measureW(fFnt, lbl);
              if (sx - tw / 2 < 8 || sx + tw / 2 > w - 8) continue;
              if (tryPlace(sx - tw / 2 - 4, sy + 5, sx + tw / 2 + 4, sy + 17)) {
                haloText(sc, lbl, sx, sy + 14, alpha(T.fg2, litFile[i] ? 0.96 : 0.84), T.bg, 'center', fFnt);
                shown++;
              }
            }
          }
        }
      }
    }

    function render(updateDom = false) {
      if (baking) return; // firstBake() is followed by a full render
      const T = cachedT;
      const w = stageW, H = stageH;
      if (!S.camInited) fitFullNow(false);

      ensureBaked(T);

      const k = S.cam.k;
      const ox = w / 2 - S.cam.x * k;
      const oy = H / 2 - S.cam.y * k;
      const toSX = x => x * k + ox;
      const toSY = y => y * k + oy;
      view = { w, h: H, k, ox, oy };

      const relZoom = k / Math.max(0.01, S.baseK);
      const zTxt = relZoom > 1.12 ? `${relZoom.toFixed(1)}×` : '';
      if (zTxt !== lastZoomTxt) {
        lastZoomTxt = zTxt;
        zoomRead.hidden = !zTxt;
        if (zTxt) zoomRead.textContent = zTxt;
        syncTouchAction();
      }

      const cas = S.cascade;
      const casActive = cas >= 0;
      const waveR = casActive ? Math.max(0, 705 * (1 - clamp(cas / 0.90, 0, 1))) : -1;
      const waveH = casActive ? MAX_H * (1 - clamp((cas - 0.40) / 0.50, 0, 1)) : -1;
      const hasThmSel = S.selType === 'thm' && S.selThm >= 0;
      const hasDirSel = S.selType === 'dir' && S.selDir >= 0;
      const hasFileSel = S.selType === 'file' && S.selFile >= 0;

      // 1. Rebuild cached static scene ONLY when camera, selection, sector-hover, cascade, or theme change!
      //    (Zero rebuilds while sweeping hover across any of the 2,270 individual stars or 116 theorems!)
      const sKey = `${w}x${H}x${canvasDpr}|${T.dark ? 1 : 0}|${S.cam.x.toFixed(2)},${S.cam.y.toFixed(2)},${k.toFixed(5)}|` +
        `${S.selType}:${S.selThm}:${S.selDir}:${S.selFile}|${S.hovTerr}|` +
        `${S.drawerOpen ? 1 : 0}|${casActive ? cas.toFixed(3) : -1}`;
      if (sKey !== sceneKey) {
        sceneKey = sKey;
        renderStaticScene(sceneCtx, w, H, k, ox, oy, T, relZoom, cas, casActive, waveR, waveH, hasThmSel, hasDirSel, hasFileSel);
      }

      // 2. Single GPU texture blit of cached static scene (< 0.1ms!)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(sceneCanvas, 0, 0);
      ctx.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);

      // 3. Zero-rebuild dynamic hover X-ray arcs, theorem hover edges, reticles & drawer spotlight (< 0.25ms!)
      const hovFile = !casActive && S.hovType === 'file' && S.hovIdx >= 0 ? S.hovIdx : -1;
      const hovThm = !casActive && S.hovType === 'thm' && S.hovIdx >= 0 ? S.hovIdx : -1;
      if (hovFile >= 0) {
        const f = files[hovFile], sx = toSX(f[5]), sy = toSY(f[6]);
        if (!hasFileSel || hovFile !== S.selFile) {
          drawFileRelations(ctx, hovFile, sx, sy, k, ox, oy, T, true, null, 0.80);
        }
        ctx.beginPath(); ctx.arc(sx, sy, 8.2, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(T.dark ? '#ffffff' : T.blue, 0.94); ctx.lineWidth = 1.5; ctx.stroke();
        ctx.beginPath(); ctx.arc(sx, sy, 3.0, 0, Math.PI * 2);
        ctx.fillStyle = T.dark ? '#ffffff' : T.blue; ctx.fill();
      } else if (hovThm >= 0) {
        const thmScale = clamp(Math.pow(k / 0.40, 0.30), 0.84, 1.75);
        const hUp = [], hDn = [];
        for (let ei = 0; ei < edges.length; ei++) {
          const [u, v] = edges[ei];
          if (u !== hovThm && v !== hovThm) continue;
          const a = thms[u], b = thms[v];
          const ax = a.x * k + ox, ay = a.y * k + oy, bx0 = b.x * k + ox, by0 = b.y * k + oy;
          const mx = (ax + bx0) * 0.5 + (ox - (ax + bx0) * 0.5) * 0.26;
          const my = (ay + by0) * 0.5 + (oy - (ay + by0) * 0.5) * 0.26;
          (v === hovThm ? hUp : hDn).push(ax, ay, mx, my, bx0, by0);
        }
        const drawH = (arr, col) => {
          if (!arr.length) return;
          ctx.beginPath();
          for (let i = 0; i < arr.length; i += 6) {
            ctx.moveTo(arr[i], arr[i + 1]); ctx.quadraticCurveTo(arr[i + 2], arr[i + 3], arr[i + 4], arr[i + 5]);
          }
          ctx.strokeStyle = alpha(col, 0.82); ctx.lineWidth = 1.55; ctx.stroke();
        };
        drawH(hUp, T.amber); drawH(hDn, T.blue);
        if (!hasThmSel || hovThm !== S.selThm) {
          const t = thms[hovThm], sx = toSX(t.x), sy = toSY(t.y);
          const r = (t.id === 'sol-both' ? 8.5 : t.k === 'export' ? 5.2 : 4.3) * thmScale;
          ctx.beginPath(); ctx.arc(sx, sy, r + 4.8, 0, Math.PI * 2);
          ctx.strokeStyle = alpha(T.blue, 0.88); ctx.lineWidth = 1.6; ctx.stroke();
        }
      }
      if (S.peekPt) {
        const sx = toSX(S.peekPt.x), sy = toSY(S.peekPt.y);
        if (sx > -20 && sx < w + 20 && sy > -20 && sy < H + 20) {
          ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2);
          ctx.strokeStyle = alpha(T.amber, 0.92); ctx.lineWidth = 1.8; ctx.stroke();
          if (S.peekPt.label) haloText(ctx, S.peekPt.label, sx, sy - 16, T.amber, T.bg, 'center', `700 10px ${T.mono}`);
        }
      }

      // 4. Batched animated photons (6 draw calls total instead of 180!)
      const coreCol = T.dark ? '#ffffff' : T.bg;
      if (cachedPhotons.length) {
        const ambPts = [], bluPts = [];
        for (let i = 0; i < cachedPhotons.length; i++) {
          const p = cachedPhotons[i];
          const t = (S.phase + (i % 7) * 0.143) % 1;
          const mt = 1 - t;
          const px = mt * mt * p[0] + 2 * mt * t * p[2] + t * t * p[4];
          const py = mt * mt * p[1] + 2 * mt * t * p[3] + t * t * p[5];
          if (px < -10 || px > w + 10 || py < -10 || py > H + 10) continue;
          (p[6] === 0 ? ambPts : bluPts).push(px, py);
        }
        const drawPhotonBatch = (pts, col) => {
          if (!pts.length) return;
          ctx.beginPath();
          for (let i = 0; i < pts.length; i += 2) { ctx.moveTo(pts[i] + 4.6, pts[i + 1]); ctx.arc(pts[i], pts[i + 1], 4.6, 0, Math.PI * 2); }
          ctx.fillStyle = alpha(col, 0.28); ctx.fill();
          ctx.beginPath();
          for (let i = 0; i < pts.length; i += 2) { ctx.moveTo(pts[i] + 2.2, pts[i + 1]); ctx.arc(pts[i], pts[i + 1], 2.2, 0, Math.PI * 2); }
          ctx.fillStyle = col; ctx.fill();
          ctx.beginPath();
          for (let i = 0; i < pts.length; i += 2) { ctx.moveTo(pts[i] + 1.1, pts[i + 1]); ctx.arc(pts[i], pts[i + 1], 1.1, 0, Math.PI * 2); }
          ctx.fillStyle = coreCol; ctx.fill();
        };
        drawPhotonBatch(ambPts, T.amber);
        drawPhotonBatch(bluPts, T.blue);
      }

      // 5. Pulsing active file-star reticle
      if (hasFileSel) {
        const f = files[S.selFile], sx = toSX(f[5]), sy = toSY(f[6]);
        const pulse = 1 + 0.16 * Math.sin(S.phase * Math.PI * 4);
        ctx.fillStyle = alpha(T.blue, 0.26);
        ctx.beginPath(); ctx.arc(sx, sy, 15 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx, sy, 9.5 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(T.blue, 0.92); ctx.lineWidth = 1.4; ctx.stroke();
        ctx.beginPath(); ctx.arc(sx, sy, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = T.dark ? '#ffffff' : T.blue; ctx.fill();
        ctx.strokeStyle = T.blue; ctx.lineWidth = 1.6; ctx.stroke();
      }

      // 6. Rich 3-Line Per-Point Hover Telemetry Card (drawer-aware & theme-native!)
      const pl = (n, s) => `${num(n)} ${s}${n === 1 ? '' : 's'}`;
      if (S.hovType === 'thm' && S.hovIdx >= 0) {
        const t = thms[S.hovIdx];
        const l2 = `${pl(t.anc, 'prereq')} → ${t.desc} downstream · depth ${t.h}${t.fi >= 0 ? ` · ${num(files[t.fi][2])}L` : ''}`;
        drawPointCard(toSX(t.x), toSY(t.y), t.t, t.tier || t.k, T.blue, l2, `${t.d} · click for Lean 4 proof`, w, H, T);
      } else if (S.hovType === 'file' && S.hovIdx >= 0) {
        const f = files[S.hovIdx], tb = terrs[fileTerr[S.hovIdx]], col = terrCols[fileTerr[S.hovIdx]];
        const l2 = `${pl(f[2], 'line')} · ${pl(f[3], 'thm')} · ${pl(f[7].length, 'import')} · ${pl(fileCallers[S.hovIdx].length, 'caller')}`;
        drawPointCard(toSX(f[5]), toSY(f[6]), `${fileStem(S.hovIdx)}.lean`, tb.short, col, l2, `${f[0]} · click for full proof`, w, H, T);
      } else if (S.hovType === 'dir' && S.hovIdx >= 0) {
        const cl = clusters[S.hovIdx], tb = terrs[cl[1]], col = terrCols[cl[1]];
        drawPointCard(toSX(cl[5]), toSY(cl[6]), cl[7], tb.short, col, `${pl(cl[2], '.lean module')} · ${pl(cl[4], 'line')}`, `${cl[8] || 'lean/'} · click to browse proofs`, w, H, T);
      } else if (S.hovTerr >= 0) {
        const tb = terrs[S.hovTerr], tm = terrMid[S.hovTerr], col = terrCols[S.hovTerr];
        const tx = ox + (WRLD.rOut - 40) * k * tm.ca;
        const ty = oy + (WRLD.rOut - 40) * k * tm.sa;
        drawPointCard(tx, ty, tb.label, `${tb.pct}%`, col, `${pl(tb.files, '.lean file')} · ${pl(tb.lines, 'line')}`, `Click to fly into ${tb.short}`, w, H, T);
      }

      // ---- 6. Update single-line inspector footer (structured card on mobile!) & drawer
      if (updateDom || S.dirtyDom) {
        S.dirtyDom = false;
        cascadeBtn.setAttribute('aria-pressed', String(casActive));
        cascadeBtn.textContent = casActive ? '● Playing' : '▶ Cascade';
        const curId = hasThmSel ? thms[S.selThm].id : hasDirSel && clusters[S.selDir][0] < 0 ? terrs[clusters[S.selDir][1]].id : '';
        let activeJumpBtn = null;
        all('[data-jump]', hudBot).forEach(b => {
          const on = b.dataset.jump === curId;
          b.setAttribute('aria-pressed', String(on));
          if (on) activeJumpBtn = b;
        });
        if (activeJumpBtn && hudBot.scrollWidth > hudBot.clientWidth + 4) {
          const targetLeft = Math.max(0, activeJumpBtn.offsetLeft - hudBot.clientWidth / 2 + activeJumpBtn.offsetWidth / 2);
          hudBot.scrollTo({ left: targetLeft, behavior: reducedMotion() ? 'auto' : 'smooth' });
        }

        if (hasFileSel) {
          const f = files[S.selFile], rel = fileRelPath(S.selFile), stem = fileStem(S.selFile);
          footEl.innerHTML =
            `<span class="ns-ft-title"><strong>${esc(stem)}.lean</strong></span>` +
            `<span class="ink">${esc(f[0])} · ${num(f[2])} lines · ${f[3]} thms · <strong class="amber">${f[7].length}</strong> imports · <strong class="blue">${fileCallers[S.selFile].length}</strong> callers</span>` +
            `<span class="ns-ft-meta">` +
              `<span><a href="${esc(`${GH_BLOB}/${rel}.lean`)}" target="_blank" rel="noopener">GitHub ↗</a></span>` +
            `</span>` +
            `<button type="button" class="ns-code-toggle" data-toggle-drawer aria-pressed="${S.drawerOpen}">${S.drawerOpen ? 'Hide proof ✕' : 'Read proof { }'}</button>`;
        } else if (hasThmSel) {
          const t = thms[S.selThm];
          footEl.innerHTML =
            `<span class="ns-ft-title"><strong>${esc(t.t)}</strong></span>` +
            `<span class="ink">${esc(t.g)}</span>` +
            `<span class="ns-ft-meta">` +
              `<span><strong class="amber">${t.anc}</strong> prereqs → <strong class="blue">${t.desc}</strong> downstream</span>` +
              (t.u ? `<span class="ns-decl-link"><a href="${esc(t.u)}" target="_blank" rel="noopener" title="${esc(t.d)}"><code>${esc(t.d)}</code></a></span>` : '') +
            `</span>` +
            `<button type="button" class="ns-code-toggle" data-toggle-drawer aria-pressed="${S.drawerOpen}">${S.drawerOpen ? 'Hide proof ✕' : 'Lean proof { }'}</button>`;
        } else if (hasDirSel) {
          const cl = clusters[S.selDir];
          const url = cl[8] ? `${GH_TREE}/${cl[8]}` : GH_TREE;
          footEl.innerHTML =
            `<span class="ns-ft-title"><strong>${esc(cl[7])}</strong></span>` +
            `<span class="ink"><strong>${num(cl[2])}</strong> .lean files (${num(cl[4])} lines) · tap any star to trace imports &amp; proof</span>` +
            `<span class="ns-ft-meta">` +
              `<span><a href="${esc(url)}" target="_blank" rel="noopener">GitHub ↗</a></span>` +
            `</span>` +
            `<button type="button" class="ns-code-toggle" data-toggle-drawer aria-pressed="${S.drawerOpen}">${S.drawerOpen ? 'Hide files ✕' : `Browse ${num(cl[2])} proofs { }`}</button>`;
        }
        syncTouchAction();
        renderDrawer();
      }
    }

    function drawPointCard(sx, sy, title, badge, badgeCol, line2, line3, w, H, T) {
      const { rx } = drawerLayout(w, H);
      const availRight = Math.max(220, w - rx - 8);
      const f1 = `600 11px ${T.sans}`, fb = `700 8.5px ${T.mono}`, f2 = `600 9.6px ${T.mono}`, f3 = `500 9.2px ${T.mono}`;
      const wt = measureW(f1, title), wb = badge ? measureW(fb, badge) + 12 : 0;
      const w2 = measureW(f2, line2), w3 = line3 ? measureW(f3, line3) : 0;
      const bw = Math.min(availRight - 10, Math.max(wt + wb + (badge ? 8 : 0), w2, w3) + 20);
      const bh = line3 ? 52 : 38;
      const bx = clamp(sx + 14, 8, Math.max(8, availRight - bw));
      const by = sy - bh - 14 < 44 ? Math.min(H - bh - 46, sy + 16) : sy - bh - 14;
      ctx.save();
      ctx.shadowColor = T.dark ? 'rgba(0,0,0,0.68)' : 'rgba(15,23,42,0.16)';
      ctx.shadowBlur = T.dark ? 16 : 18;
      ctx.fillStyle = T.dark ? '#17171c' : '#ffffff';
      rrect(ctx, bx, by, bw, bh, 8); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = alpha(badgeCol || T.blue, T.dark ? 0.45 : 0.36);
      ctx.lineWidth = 1;
      rrect(ctx, bx + 0.5, by + 0.5, bw - 1, bh - 1, 8); ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = T.dark ? '#f4f4f0' : '#18181b';
      ctx.font = f1;
      ctx.fillText(title, bx + 10, by + 16, bw - wb - 24);
      if (badge) {
        const px = bx + bw - wb - 8, py = by + 6;
        ctx.fillStyle = alpha(badgeCol || T.blue, T.dark ? 0.22 : 0.13);
        rrect(ctx, px, py, wb, 14, 999); ctx.fill();
        ctx.fillStyle = badgeCol || T.blue;
        ctx.font = fb; ctx.textAlign = 'center';
        ctx.fillText(badge, px + wb / 2, py + 10);
        ctx.textAlign = 'left';
      }
      ctx.fillStyle = T.dark ? 'rgba(244,244,240,0.86)' : 'rgba(24,24,27,0.84)';
      ctx.font = f2;
      ctx.fillText(line2, bx + 10, by + 31, bw - 20);
      if (line3) {
        ctx.fillStyle = T.dark ? 'rgba(244,244,240,0.58)' : 'rgba(24,24,27,0.56)';
        ctx.font = f3;
        ctx.fillText(line3, bx + 10, by + 44, bw - 20);
      }
    }

    // --------------------------------------------------- O(1) CSR spatial grid picking & multi-touch
    function pick(mx, my, touch = false) {
      const { k, ox, oy } = view;
      let bestT = -1, bestTD = touch ? 24 : 13.5;
      for (let i = 0; i < NT; i++) {
        const d = Math.hypot(thms[i].x * k + ox - mx, thms[i].y * k + oy - my);
        if (d < bestTD) { bestTD = d; bestT = i; }
      }
      if (bestT >= 0) return { type: 'thm', idx: bestT, terr: -1 };

      // Pick ANY of the 2,270 individual .lean stars at EVERY zoom level via O(1) CSR spatial grid!
      const wx = (mx - ox) / k, wy = (my - oy) / k;
      const pxThr = touch ? (k >= 1.0 ? 20 : 14) : (k >= 1.0 ? 12 : 8.5);
      const thr = pxThr / k;
      const gx0 = clamp(((wx - thr - FGRID_MIN) * FGRID_INV) | 0, 0, FGRID_N - 1);
      const gx1 = clamp(((wx + thr - FGRID_MIN) * FGRID_INV) | 0, 0, FGRID_N - 1);
      const gy0 = clamp(((wy - thr - FGRID_MIN) * FGRID_INV) | 0, 0, FGRID_N - 1);
      const gy1 = clamp(((wy + thr - FGRID_MIN) * FGRID_INV) | 0, 0, FGRID_N - 1);
      let bestF = -1, bestFD2 = thr * thr;
      for (let gy = gy0; gy <= gy1; gy++) {
        const row = gy * FGRID_N;
        for (let gx = gx0; gx <= gx1; gx++) {
          const c = row + gx;
          for (let p = fGridOff[c], e = fGridOff[c + 1]; p < e; p++) {
            const i = fGridIds[p];
            const dx = files[i][5] - wx;
            if (dx > thr || dx < -thr) continue;
            const dy = files[i][6] - wy;
            if (dy > thr || dy < -thr) continue;
            const d2 = dx * dx + dy * dy;
            if (d2 < bestFD2) { bestFD2 = d2; bestF = i; }
          }
        }
      }
      if (bestF >= 0) return { type: 'file', idx: bestF, terr: fileTerr[bestF] };

      let bestC = -1, bestCD = touch ? 22 : 13;
      for (let i = 0; i < NC; i++) {
        const dist = Math.hypot(clusters[i][5] * k + ox - mx, clusters[i][6] * k + oy - my);
        if (dist < bestCD) { bestCD = dist; bestC = i; }
      }
      if (bestC >= 0) return { type: 'dir', idx: bestC, terr: clusters[bestC][1] };

      const rad = Math.hypot(wx, wy);
      if (rad >= WRLD.rIn - 10 && rad <= WRLD.rOut + 42) {
        let ang = Math.atan2(wy, wx);
        if (ang < 0) ang += Math.PI * 2;
        for (let ti = 0; ti < terrs.length; ti++) {
          const tb = terrs[ti];
          let a = ang;
          if (a < tb.a0) a += Math.PI * 2;
          if (a >= tb.a0 && a <= tb.a1) {
            const rootC = clByTerrRoot.get(tb.id);
            return { type: 'terr', idx: rootC !== undefined ? rootC : -1, terr: ti };
          }
        }
      }
      return null;
    }

    const pointers = new Map();
    let dragging = false, panMoved = false, downPt = [0, 0], lastPt = [0, 0], lastDragTs = 0;
    let pinchDist = 0, pinchMid = [0, 0], lastTapTs = 0, lastTapPt = [0, 0];
    let pendingHoverPt = null, hoverPrefetchTimer = 0;

    canvas.addEventListener('touchstart', ev => {
      if (ev.touches.length >= 2) {
        ev.preventDefault();
      }
    }, { passive: false });
    canvas.addEventListener('touchmove', ev => {
      if (ev.touches.length >= 2) ev.preventDefault();
    }, { passive: false });

    canvas.addEventListener('pointerdown', ev => {
      const isTouch = ev.pointerType === 'touch';
      const pt = ptOf(canvas, ev);
      pointers.set(ev.pointerId, pt);
      S.vel.x = 0; S.vel.y = 0; S.camTarget = null;
      if (pointers.size === 2) {
        const [p1, p2] = [...pointers.values()];
        pinchDist = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
        pinchMid = [(p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5];
        panMoved = true;
      } else {
        if (!isTouch || !canvas.classList.contains('scroll-safe')) {
          canvas.setPointerCapture?.(ev.pointerId);
        }
        dragging = true; panMoved = false; downPt = pt; lastPt = pt; lastDragTs = performance.now();
        if (!isTouch) canvas.classList.add('dragging');
      }
    });

    canvas.addEventListener('pointermove', ev => {
      const isTouch = ev.pointerType === 'touch';
      const pt = ptOf(canvas, ev);
      if (pointers.has(ev.pointerId)) {
        pointers.set(ev.pointerId, pt);
        if (pointers.size === 2) {
          const [p1, p2] = [...pointers.values()];
          const d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
          const mid = [(p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5];
          S.cam.x -= (mid[0] - pinchMid[0]) / S.cam.k;
          S.cam.y -= (mid[1] - pinchMid[1]) / S.cam.k;
          if (pinchDist > 4 && d > 4) smoothZoomBy(d / pinchDist, mid[0], mid[1], true);
          else requestDraw();
          pinchDist = d;
          pinchMid = mid;
          return;
        }
        if (dragging) {
          if (isTouch && canvas.classList.contains('scroll-safe')) {
            const tdx = pt[0] - downPt[0], tdy = pt[1] - downPt[1];
            if (Math.hypot(tdx, tdy) > 10) panMoved = true;
            if (Math.abs(tdx) > Math.abs(tdy) * 1.4 && Math.abs(tdx) > 26) {
              flashGestureToast('Two fingers to pan and zoom · ⤢ for fullscreen');
            }
            return;
          }
          const now = performance.now();
          const dt = Math.max(0.004, Math.min(0.05, (now - lastDragTs) / 1000));
          const dx = pt[0] - lastPt[0], dy = pt[1] - lastPt[1];
          const slop = isTouch ? 10 : 3;
          if (Math.hypot(pt[0] - downPt[0], pt[1] - downPt[1]) > slop) panMoved = true;
          if (panMoved) {
            const wx = -dx / S.cam.k, wy = -dy / S.cam.k;
            S.cam.x += wx; S.cam.y += wy;
            S.vel.x = S.vel.x * 0.55 + (wx / dt) * 0.45;
            S.vel.y = S.vel.y * 0.55 + (wy / dt) * 0.45;
            requestDraw();
          }
          lastPt = pt; lastDragTs = now;
          return;
        }
      }
      if (!isTouch) {
        pendingHoverPt = pt;
        requestDraw();
      }
    });

    const endPtr = ev => {
      const isTouch = ev.pointerType === 'touch';
      const wasClick = pointers.size === 1 && dragging && !panMoved && ev.type === 'pointerup';
      const now = performance.now();
      pointers.delete(ev.pointerId);
      if (pointers.size < 2) pinchDist = 0;
      if (pointers.size === 0) {
        dragging = false;
        canvas.classList.remove('dragging');
        if (now - lastDragTs > 75 || reducedMotion()) { S.vel.x = 0; S.vel.y = 0; }
        else if (Math.hypot(S.vel.x, S.vel.y) > 20) requestDraw();
      }
      if (wasClick) {
        S.vel.x = 0; S.vel.y = 0;
        const pt = ptOf(canvas, ev);
        const pk = pick(pt[0], pt[1], isTouch);
        const isDblTap = isTouch && (now - lastTapTs < 320) && Math.hypot(pt[0] - lastTapPt[0], pt[1] - lastTapPt[1]) < 32;
        lastTapTs = isDblTap ? 0 : now;
        lastTapPt = pt;

        if (isDblTap) {
          if (pk && pk.type === 'thm') { S.drawerOpen = true; selectTheorem(pk.idx, { fit: true }); }
          else if (pk && pk.type === 'dir' && pk.idx >= 0) { S.drawerOpen = true; selectCluster(pk.idx, { fit: true }); }
          else { smoothZoomBy(2.1, pt[0], pt[1], false); syncTouchAction(); }
        } else if (pk) {
          if (pk.type === 'thm') selectTheorem(pk.idx, { fit: false });
          else if (pk.type === 'file') selectFile(pk.idx, { openDrawer: true, fit: false });
          else if (pk.type === 'terr' && pk.idx >= 0) selectCluster(pk.idx, { fit: true });
          else if (pk.idx >= 0) selectCluster(pk.idx, { fit: false });
        }
      }
    };
    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);

    canvas.addEventListener('pointerleave', () => {
      pendingHoverPt = null;
      clearTimeout(hoverPrefetchTimer);
      if (S.hovType !== null || S.hovTerr !== -1) {
        S.hovType = null; S.hovIdx = -1; S.hovTerr = -1;
        requestDraw();
      }
    });

    canvas.addEventListener('wheel', ev => {
      ev.preventDefault();
      const dy = ev.deltaMode === 1 ? ev.deltaY * 18 : ev.deltaMode === 2 ? ev.deltaY * 180 : ev.deltaY;
      const sens = ev.ctrlKey ? 0.011 : 0.0024;
      smoothZoomBy(clamp(Math.exp(-dy * sens), 0.55, 1.85), ...ptOf(canvas, ev), false);
    }, { passive: false });

    canvas.addEventListener('dblclick', ev => {
      const pt = ptOf(canvas, ev);
      const pk = pick(pt[0], pt[1]);
      if (pk && pk.type === 'thm') { S.drawerOpen = true; selectTheorem(pk.idx, { fit: true }); }
      else if (pk && pk.type === 'dir' && pk.idx >= 0) { S.drawerOpen = true; selectCluster(pk.idx, { fit: true }); }
      else smoothZoomBy(2.15, pt[0], pt[1], false);
    });

    function triggerCascade() {
      S.cascadeFreeze = false; S.vel.x = 0; S.vel.y = 0;
      if (S.cascade >= 0) { S.cascade = -1; S.dirtyDom = true; requestDraw(); return; }
      selectTheorem(defaultThm, { fit: false, record: false });
      fitFullNow(true);
      S.cascade = 0.001;
      S.dirtyDom = true;
      requestDraw();
    }

    function setFullscreen(on) {
      S.fullscreen = on;
      fig.classList.toggle('ns-fullscreen', on);
      document.body.style.overflow = (on || (S.drawerOpen && isMobileSheet())) ? 'hidden' : '';
      const btn = $('[data-hud="fs"]', hudBtns);
      if (btn) btn.textContent = on ? '✕' : '⤢';
      syncTouchAction();
      requestAnimationFrame(() => { syncStageSize(); fitFullNow(false); S.dirtyDom = true; requestDraw(); });
    }

    function toggleDrawer(force) {
      S.drawerOpen = force !== undefined ? force : !S.drawerOpen;
      if (!S.drawerOpen) S.sheetTall = false;
      if (S.drawerOpen) maybeLoadProof();
      S.dirtyDom = true; requestDraw();
    }

    cascadeBtn.addEventListener('click', triggerCascade);

    function handleHudAction(a) {
      if (a === 'zin') { smoothZoomBy(1.55); syncTouchAction(); }
      else if (a === 'zout') { smoothZoomBy(1 / 1.55); syncTouchAction(); }
      else if (a === 'fit') { fitSelection(true); syncTouchAction(); requestDraw(); }
      else if (a === 'full') { // back to how the map opened
        toggleDrawer(false);
        selectTheorem(defaultThm, { fit: false });
        fitFullNow(true);
      }
      else if (a === 'code') toggleDrawer();
      else if (a === 'fs') setFullscreen(!S.fullscreen);
    }
    all('[data-hud]', hudBtns).forEach(b => b.addEventListener('click', () => handleHudAction(b.dataset.hud)));
    all('[data-hud]', mobZoom).forEach(b => b.addEventListener('click', () => handleHudAction(b.dataset.hud)));

    all('[data-jump]', hudBot).forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.jump, jt = b.dataset.jtype;
      if (jt === 'thm' && thmById.has(id)) selectTheorem(thmById.get(id), { fit: true });
      else if (jt === 'terr' && clByTerrRoot.has(id)) selectCluster(clByTerrRoot.get(id), { fit: true });
    }));

    footEl.addEventListener('click', ev => {
      if (ev.target.closest('[data-toggle-drawer]')) toggleDrawer();
    });

    if (scrimEl) scrimEl.addEventListener('click', () => toggleDrawer(false));

    // Native mobile bottom-sheet drag handle (swipe up = full 90dvh, swipe down = half/close, tap = toggle!)
    let sheetDrag = null;
    drawerEl.addEventListener('pointerdown', ev => {
      const grab = ev.target.closest('[data-sheet-grab]');
      if (!grab || !isMobileSheet()) return;
      grab.setPointerCapture?.(ev.pointerId);
      sheetDrag = { id: ev.pointerId, y0: ev.clientY, dy: 0, h0: drawerEl.getBoundingClientRect().height };
      drawerEl.classList.add('sheet-dragging');
    });
    drawerEl.addEventListener('pointermove', ev => {
      if (!sheetDrag || ev.pointerId !== sheetDrag.id) return;
      const dy = ev.clientY - sheetDrag.y0;
      sheetDrag.dy = dy;
      if (dy < 0) {
        drawerEl.style.transform = '';
        drawerEl.style.height = clamp(sheetDrag.h0 - dy, 180, window.innerHeight * 0.92) + 'px';
      } else if (S.sheetTall) {
        const nextH = sheetDrag.h0 - dy;
        if (nextH >= window.innerHeight * 0.45) {
          drawerEl.style.transform = '';
          drawerEl.style.height = nextH + 'px';
        } else {
          drawerEl.style.height = Math.round(window.innerHeight * 0.45) + 'px';
          drawerEl.style.transform = `translateY(${Math.round(window.innerHeight * 0.45 - nextH)}px)`;
        }
      } else {
        drawerEl.style.height = '';
        drawerEl.style.transform = `translateY(${Math.max(0, dy)}px)`;
      }
    });
    const endSheetDrag = ev => {
      if (!sheetDrag || ev.pointerId !== sheetDrag.id) return;
      const { dy } = sheetDrag;
      sheetDrag = null;
      drawerEl.classList.remove('sheet-dragging');
      drawerEl.style.height = '';
      drawerEl.style.transform = '';
      if (Math.abs(dy) < 10) { S.sheetTall = !S.sheetTall; renderDrawer(); }
      else if (dy < -55) { S.sheetTall = true; renderDrawer(); }
      else if (dy > 85) {
        if (S.sheetTall && dy < 220) { S.sheetTall = false; renderDrawer(); }
        else toggleDrawer(false);
      }
    };
    drawerEl.addEventListener('pointerup', endSheetDrag);
    drawerEl.addEventListener('pointercancel', endSheetDrag);

    // ---- Drawer hover prefetch + live canvas spotlight + clicks
    drawerEl.addEventListener('pointerover', ev => {
      const bt = ev.target.closest('[data-jump-thm]');
      if (bt) {
        const t = thms[+bt.dataset.jumpThm];
        if (t) {
          S.peekPt = { x: t.x, y: t.y, label: t.d.split('.').slice(-1)[0] };
          if (t.m) loadLeanFile(t.m.replace(/\./g, '/'));
          requestDraw();
        }
        return;
      }
      const of = ev.target.closest('[data-open-file]');
      if (of) {
        const fi = +of.dataset.openFile, f = files[fi];
        if (f) {
          S.peekPt = { x: f[5], y: f[6], label: `${fileStem(fi)}.lean` };
          loadLeanFile(fileRelPath(fi));
          requestDraw();
        }
      }
    });
    drawerEl.addEventListener('pointerleave', () => {
      if (S.peekPt) { S.peekPt = null; requestDraw(); }
    });

    drawerEl.addEventListener('click', ev => {
      if (ev.target.closest('[data-close-drawer]')) { toggleDrawer(false); return; }
      if (ev.target.closest('[data-drawer-tall]')) { S.sheetTall = !S.sheetTall; renderDrawer(); return; }
      if (ev.target.closest('[data-drawer-wide]')) { S.drawerWide = !S.drawerWide; S.dirtyDom = true; requestDraw(); return; }
      if (ev.target.closest('[data-drawer-back]')) { goBack(); return; }
      const tabBtn = ev.target.closest('[data-code-tab]');
      if (tabBtn) { S.codeTab = tabBtn.dataset.codeTab; if (S.codeTab === 'full') maybeLoadProof(); S.dirtyDom = true; requestDraw(); return; }
      if (ev.target.closest('[data-show-all-lines]')) { S.showAllLines = true; S.dirtyDom = true; requestDraw(); return; }
      const copyBtn = ev.target.closest('[data-copy-proof]');
      if (copyBtn) {
        const rel = activeRelPath(), entry = rel ? leanCache.get(rel) : null;
        if (entry && entry.text && navigator.clipboard) {
          navigator.clipboard.writeText(entry.text).then(() => {
            copyBtn.textContent = 'Copied ✓';
            setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1400);
          }).catch(() => {});
        }
        return;
      }
      if (ev.target.closest('[data-fit-imports]')) {
        const fi = S.selType === 'file' ? S.selFile : S.selType === 'thm' ? thms[S.selThm].fi : -1;
        if (fi < 0) return;
        const { rx, ry } = drawerLayout(stageW, stageH);
        const availW = Math.max(180, stageW - (rx ? rx + 24 : 50));
        const availH = Math.max(160, stageH - (ry ? ry + 56 : 92));
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        const add = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
        add(files[fi][5], files[fi][6]);
        for (const im of files[fi][7]) add(files[im][5], files[im][6]);
        const spanX = Math.max(180, (x1 - x0) + 120), spanY = Math.max(180, (y1 - y0) + 120);
        const k = clamp(Math.min(availW / spanX, availH / spanY), 0.30, 5.5);
        S.camTarget = { x: (x0 + x1) / 2 + (rx * 0.5) / k, y: (y0 + y1) / 2 + (ry * 0.5 + 10) / k, k };
        requestDraw();
        return;
      }
      const glBtn = ev.target.closest('[data-goto-line]');
      if (glBtn) { S.selLine = +glBtn.dataset.gotoLine; S.showAllLines = true; S.dirtyDom = true; requestDraw(); return; }
      const bt = ev.target.closest('[data-jump-thm]');
      if (bt) { selectTheorem(+bt.dataset.jumpThm); return; }
      const bd = ev.target.closest('[data-jump-dir]');
      if (bd) { selectCluster(+bd.dataset.jumpDir); return; }
      const of = ev.target.closest('[data-open-file]');
      if (of) { selectFile(+of.dataset.openFile, { openDrawer: true, fit: true }); return; }
      if (ev.target.closest('[data-more-files]')) {
        S.dirLimit += 120;
        if (S.selType === 'dir' && S.selDir >= 0) renderClusterFileList(S.selDir);
      }
    });

    drawerEl.addEventListener('input', ev => {
      const fi = ev.target.closest('[data-dir-filter]');
      if (!fi || S.selType !== 'dir' || S.selDir < 0) return;
      S.dirFilter = fi.value; S.dirLimit = 80;
      renderClusterFileList(S.selDir);
    });

    // ---- Instant Zero-Latency Global Search Popover (116 theorems + 95 clusters + ALL 2,270 files!)
    let searchHits = [], searchSel = 0;

    function runSearch(q) {
      const ql = q.trim().toLowerCase();
      if (ql.length < 2) { searchPop.hidden = true; searchHits = []; return; }
      const hits = [];
      for (let i = 0; i < NT && hits.length < 4; i++) {
        const t = thms[i];
        if (t.id.toLowerCase().includes(ql) || t.d.toLowerCase().includes(ql) || t.t.toLowerCase().includes(ql) || (window.zhT && window.zhT(t.t).toLowerCase().includes(ql))) {
          hits.push({ kind: 'thm', idx: i, title: t.t, sub: t.d });
        }
      }
      for (let j = 0; j < NC && hits.length < 6; j++) {
        const i = clBySize[j], c = clusters[i];
        if (c[7].toLowerCase().includes(ql) || c[8].toLowerCase().includes(ql) || (window.zhT && window.zhT(c[7]).toLowerCase().includes(ql))) {
          hits.push({ kind: 'dir', idx: i, title: c[7], sub: `${c[8] || 'lean/'} · ${num(c[2])} files` });
        }
      }
      for (let i = 0; i < NF && hits.length < 10; i++) {
        if (files[i][0].toLowerCase().includes(ql)) {
          hits.push({ kind: 'file', idx: i, title: `${fileStem(i)}.lean`, sub: `${files[i][0]} · ${num(files[i][2])}L` });
        }
      }
      searchHits = hits; searchSel = 0; searchPop.hidden = false;
      searchPop.innerHTML = hits.length
        ? hits.map((h, i) =>
            `<button type="button" class="${i === 0 ? 'active' : ''}" data-sh="${i}">` +
              `<span class="sp-k ${h.kind}">${h.kind}</span>` +
              `<span class="sp-txt">${esc(h.title)}<span class="sp-sub">${esc(h.sub)}</span></span>` +
            `</button>`
          ).join('')
        : `<div class="ns-search-empty">No matches for “${esc(q)}”</div>`;
    }

    function closeMobileSearch() {
      stageEl.classList.remove('search-open');
      searchPop.hidden = true;
      searchEl.blur();
    }

    function activateSearchHit(h) {
      if (!h) return;
      closeMobileSearch();
      if (h.kind === 'thm') { S.drawerOpen = true; selectTheorem(h.idx); }
      else if (h.kind === 'dir') { S.drawerOpen = true; selectCluster(h.idx); }
      else if (h.kind === 'file') selectFile(h.idx, { openDrawer: true, fit: true });
    }

    if (searchOpenBtn) {
      searchOpenBtn.addEventListener('click', () => {
        stageEl.classList.add('search-open');
        searchEl.focus();
        if (searchEl.value.trim().length >= 2) runSearch(searchEl.value);
      });
    }
    if (searchCloseBtn) {
      searchCloseBtn.addEventListener('click', () => {
        searchEl.value = '';
        closeMobileSearch();
      });
    }

    searchEl.addEventListener('input', () => runSearch(searchEl.value));
    searchEl.addEventListener('focus', () => { if (searchEl.value.trim().length >= 2) runSearch(searchEl.value); });
    searchEl.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') { closeMobileSearch(); return; }
      if (searchPop.hidden || !searchHits.length) return;
      if (ev.key === 'ArrowDown') { ev.preventDefault(); searchSel = (searchSel + 1) % searchHits.length; }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); searchSel = (searchSel - 1 + searchHits.length) % searchHits.length; }
      else if (ev.key === 'Enter') { ev.preventDefault(); activateSearchHit(searchHits[searchSel]); return; }
      else return;
      all('[data-sh]', searchPop).forEach((b, i) => b.classList.toggle('active', i === searchSel));
    });
    searchPop.addEventListener('click', ev => {
      const b = ev.target.closest('[data-sh]');
      if (b) { ev.preventDefault(); activateSearchHit(searchHits[+b.dataset.sh]); }
    });
    document.addEventListener('pointerdown', ev => {
      if (!ev.target.closest('.ns-search-wrap')) {
        searchPop.hidden = true;
        if (stageEl.classList.contains('search-open')) stageEl.classList.remove('search-open');
      }
    });

    // Keyboard shortcuts (/, Space, I, W, F, R/0, +/-, [, Esc). All but / and Esc need
    // focus in the figure, so Space still scrolls the page.
    let isVisible = true;
    const isField = t => /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
    // Redrawing the drawer or footer drops focus to the body; remember it was in here.
    let inFigure = false;
    for (const type of ['pointerdown', 'focusin']) {
      document.addEventListener(type, ev => { inFigure = el.contains(ev.target); }, true);
    }

    // Capture phase, to run before the site-wide / shortcut that opens the home page search.
    document.addEventListener('keydown', ev => {
      if (ev.key !== '/' || !isVisible || ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.altKey || isField(ev.target)) return;
      ev.preventDefault();
      if (searchOpenBtn.offsetParent) searchOpenBtn.click();
      else { searchEl.focus(); searchEl.select(); }
    }, true);

    document.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') {
        if (!searchPop.hidden) { searchPop.hidden = true; searchEl.blur(); return; }
        if (S.drawerOpen) { toggleDrawer(false); return; }
        if (S.fullscreen) { setFullscreen(false); return; }
      }
      if (!isVisible || ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (isField(ev.target)) return;
      if (!el.contains(ev.target) && !(ev.target === document.body && (inFigure || S.fullscreen))) return;
      if (ev.key === ' ') {
        if (ev.target.closest('button,a,summary,[role="button"]')) return;
        ev.preventDefault(); triggerCascade();
      }
      else if (ev.key === 'f' || ev.key === 'F') { ev.preventDefault(); setFullscreen(!S.fullscreen); }
      else if (ev.key === 'r' || ev.key === 'R' || ev.key === '0') { ev.preventDefault(); S.cascade = -1; S.cascadeFreeze = false; fitFullNow(true); S.dirtyDom = true; requestDraw(); }
      else if (ev.key === 'i' || ev.key === 'I') { ev.preventDefault(); toggleDrawer(); }
      else if ((ev.key === 'w' || ev.key === 'W') && S.drawerOpen) { ev.preventDefault(); S.drawerWide = !S.drawerWide; S.dirtyDom = true; requestDraw(); }
      else if (ev.key === '+' || ev.key === '=') { ev.preventDefault(); smoothZoomBy(1.45); }
      else if (ev.key === '-' || ev.key === '_') { ev.preventDefault(); smoothZoomBy(1 / 1.45); }
      else if ((ev.key === '[' || ev.key === 'Backspace') && S.history.length) { ev.preventDefault(); goBack(); }
      else if ((ev.key === ',' || ev.key === '.') && S.selType === 'file' && S.selFile >= 0) {
        ev.preventDefault();
        const sibs = clFiles[files[S.selFile][1]], pos = filePosInCl[S.selFile];
        if (sibs.length > 1) selectFile(sibs[(pos + (ev.key === '.' ? 1 : -1) + sibs.length) % sibs.length], { openDrawer: S.drawerOpen, fit: true });
      }
    });

    // Inline prose & harness dispatcher
    fig.nsAction = a => {
      S.cascade = -1; S.cascadeFreeze = false; S.vel.x = 0; S.vel.y = 0;
      if (a.cascade !== undefined) { S.cascade = +a.cascade; S.cascadeFreeze = a.freeze === '1'; }
      if (a.drawer !== undefined) { S.drawerOpen = a.drawer === '1'; }
      if (a.wide !== undefined) { S.drawerWide = a.wide === '1'; }
      if (a.file) {
        const mod = a.file.replace(/\.lean$/, '').replace(/\//g, '.');
        const fi = fileByMod.get(mod);
        if (fi !== undefined) {
          selectFile(fi, { openDrawer: a.drawer !== '0', fit: true, animate: false, record: false });
          render(true);
          return;
        }
      }
      if (a.thm && thmById.has(a.thm)) {
        selectTheorem(thmById.get(a.thm), { fit: a.fit === '1', animate: false, record: false });
        if (a.fit !== '1') fitFullNow(false);
        render(true);
      } else if (a.terr && clByTerrRoot.has(a.terr)) {
        selectCluster(clByTerrRoot.get(a.terr), { fit: true, animate: false, record: false });
        render(true);
      } else {
        fitFullNow(false); S.dirtyDom = true; render(true);
      }
    };

    new ResizeObserver(() => {
      if (syncStageSize()) {
        if (!S.camInited) fitFullNow(false);
        else S.baseK = fitFullTarget(stageW, stageH).k;
        syncTouchAction();
        if (S.drawerOpen) renderDrawer();
        requestDraw();
      }
    }).observe(stageEl);

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => {
        if (S.fullscreen && syncStageSize()) requestDraw();
      });
    }

    document.addEventListener('themechange', () => {
      refreshThemeCache();
      requestDraw();
    });

    let rafId = 0, lastTs = 0, lastIdleDraw = 0;

    function requestDraw() {
      S.needsDraw = true;
      if (S.dirtyDom && !isVisible) { render(true); return; }
      if (!rafId && isVisible && !document.hidden) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    }

    function tick(ts) {
      rafId = 0;
      if (!isVisible || document.hidden) return;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;

      if (pendingHoverPt && !dragging && S.cascade < 0) {
        const pt = pendingHoverPt;
        pendingHoverPt = null;
        const pk = pick(pt[0], pt[1]);
        const nt = pk && pk.type !== 'terr' ? pk.type : null;
        const ni = pk && pk.type !== 'terr' ? pk.idx : -1;
        const ntr = pk && pk.type === 'terr' ? pk.terr : -1;
        if (nt !== S.hovType || ni !== S.hovIdx || ntr !== S.hovTerr) {
          S.hovType = nt; S.hovIdx = ni; S.hovTerr = ntr;
          S.needsDraw = true;
          clearTimeout(hoverPrefetchTimer);
          if (nt === 'file' && ni >= 0) {
            hoverPrefetchTimer = setTimeout(() => loadLeanFile(fileRelPath(ni)), 110);
          }
        }
        canvas.style.cursor = pk ? 'pointer' : 'grab';
      }

      let activeAnim = false;
      if (S.camTarget) {
        const t = 1 - Math.exp(-dt * 14);
        S.cam.x += (S.camTarget.x - S.cam.x) * t;
        S.cam.y += (S.camTarget.y - S.cam.y) * t;
        S.cam.k += (S.camTarget.k - S.cam.k) * t;
        if (Math.abs(S.camTarget.k - S.cam.k) < 0.0008 && Math.hypot(S.camTarget.x - S.cam.x, S.camTarget.y - S.cam.y) < 0.35) {
          S.cam = { ...S.camTarget }; S.camTarget = null;
        } else activeAnim = true;
        S.needsDraw = true;
      }

      if (!dragging && (Math.abs(S.vel.x) > 4 || Math.abs(S.vel.y) > 4)) {
        S.cam.x += S.vel.x * dt; S.cam.y += S.vel.y * dt;
        const decay = Math.exp(-dt * 9.5);
        S.vel.x *= decay; S.vel.y *= decay;
        activeAnim = true; S.needsDraw = true;
      } else if (!dragging) {
        S.vel.x = 0; S.vel.y = 0;
      }

      if (S.cascade >= 0 && !S.cascadeFreeze) {
        S.cascade += dt / 5.4;
        if (S.cascade >= 1.0) { S.cascade = -1; S.dirtyDom = true; }
        else activeAnim = true;
        S.needsDraw = true;
      }

      // Full 60-120fps during active camera/cascade/hover; battery-friendly 30fps static-scene blit when idle!
      const hasPhotons = !reducedMotion() && (S.lastPhotons > 0 || S.selType === 'file' || S.cascade >= 0);
      if (hasPhotons) {
        S.phase = (S.phase + dt * 0.22) % 1;
        if (activeAnim || S.needsDraw || S.dirtyDom || (ts - lastIdleDraw >= 32)) {
          S.needsDraw = true;
          lastIdleDraw = ts;
        }
      }

      if (S.needsDraw || S.dirtyDom) {
        S.needsDraw = false;
        render(S.dirtyDom);
      }

      if (activeAnim || hasPhotons || pendingHoverPt) {
        rafId = requestAnimationFrame(tick);
      }
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        isVisible = es[0].isIntersecting;
        if (isVisible) requestDraw();
      }, { threshold: 0.05 }).observe(fig);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) requestDraw(); });

    // In tasks of their own, so the frame shows and the page scrolls while the stars are laid out.
    firstBake(cachedT).then(() => window.inTurn(() => { render(true); requestDraw(); })).catch(e => { console.error('ns-mega', e); window.figureFailed(fig); });
  }

  // ------------------------------------------------------------------- boot
  let asked = null; // a link in the text that was pressed before the map arrived
  const atlasUrl = rootFig.dataset.atlas || rootFig.dataset.src;
  fetch(atlasUrl).then(r => {
    if (!r.ok) throw Error('atlas unavailable');
    return r.json();
  }).then(A => {
    try { mountCosmos(rootFig, A); if (asked && rootFig.nsAction) rootFig.nsAction(asked); } catch (e) { console.error('ns-mega', e); window.figureFailed(rootFig); }
  }).catch(e => {
    console.error(e);
    window.figureFailed(rootFig);
  });

  document.addEventListener('click', ev => {
    const a = ev.target.closest('a.act[href="#ns-mega"]');
    if (!a) return;
    ev.preventDefault();
    if (rootFig.nsAction) rootFig.nsAction(a.dataset); else asked = a.dataset;
    rootFig.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  });
})();
