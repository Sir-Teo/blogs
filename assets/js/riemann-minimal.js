/* Unpacking the One-Line Lean Proof of the Riemann Hypothesis
   Sibling cosmic observatory to riemann-hypothesis.js (#rh-mega):
   - Docked 7,279,198-character single-line ribbon of all 807 embedded files
   - Atmospheric 794-module radial cosmos (src/Lib outer halo -> dashed
     zero-backflow wall -> src/New middle ring -> 45 spine landmarks -> Main.lean)
   - Live Pack <-> Unpack morphing between Line 1 columns and radial graph,
     inward Cascade verification wave, subtle flowing spine photons, live
     1,398-edge bidirectional import arcs, hover-spotlight beacons, instant
     search, bottom quick-jump bar, and frosted Lean 4 / Raw-Line-1 inspector. */
(function () {
  "use strict";

  const rootFig = document.getElementById("ol-mega");
  if (!rootFig) return;

  const $ = (s, e = document) => e.querySelector(s);
  const all = (s, e = document) => [...e.querySelectorAll(s)];
  const TWO_PI = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOut = (t) => {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const fmtInt = (n) => Number(n).toLocaleString("en-US");
  const esc = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  function hexAlpha(hex, a) {
    const h = (hex || "#0155bf").replace("#", "");
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a.toFixed(3)})`;
  }

  function quadPt(ax, ay, cx, cy, bx, by, t) {
    const u = 1 - t;
    return [u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by];
  }

  function readTokens() {
    const cs = getComputedStyle(document.documentElement);
    const dark = document.documentElement.dataset.theme === "dark";
    const g = (k, fb) => (dark ? fb : (cs.getPropertyValue(k) || "").trim() || fb);
    return {
      dark,
      bg: g("--bg", dark ? "#0f0f12" : "#ffffff"),
      subtle: g("--subtle", dark ? "#17171b" : "#f3f3f2"),
      fg: g("--fg", dark ? "#f0efe9" : "#282828"),
      fg2: g("--fg-2", dark ? "#aba9a2" : "#504945"),
      fg3: g("--fg-3", dark ? "#7e7c76" : "#6b6866"),
      line: g("--line", dark ? "#252529" : "#e5e5e5"),
      line2: g("--line-2", dark ? "#3b3a40" : "#c8c8c8"),
      blue: g("--accent", dark ? "#6ea8ff" : "#0155bf"),
      amber: g("--amber", dark ? "#f6bd4b" : "#c87800"),
      good: g("--good", dark ? "#34d399" : "#0e9972"),
      bad: g("--bad", dark ? "#f85149" : "#d93025"),
      sectors: {
        blue: dark ? "#6ea8ff" : "#0155bf",
        teal: dark ? "#2dd4bf" : "#0f8b8d",
        amber: dark ? "#f6bd4b" : "#c87800",
        orange: dark ? "#fb923c" : "#c25614",
        gold: dark ? "#facc55" : "#9c7300",
        good: dark ? "#34d399" : "#0e9972",
        violet: dark ? "#a78bfa" : "#7c4dff",
        slate: dark ? "#94a3b8" : "#64748b",
      },
      sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, Roboto, sans-serif',
      mono: 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace',
    };
  }

  /* ----------------------------------------------------------- Lean 4 Syntax */
  const LEAN_TOK =
    /\b(import|open|namespace|end|section|variable|universe|set_option|theorem|lemma|def|abbrev|structure|inductive|class|instance|noncomputable|private|protected|axiom|where|let|have|show|from|fun|match|with|if|then|else|do|return|for|in|mut|by|calc|suffices|deriving|extends|attribute)\b|\b(grind|grw|aesop|fun_prop|field|field_simp|bound|lia|ring|ring_nf|linarith|nlinarith|omega|positivity|norm_num|simp|simp_all|simpa|dsimp|push_neg|contrapose|gcongr|congr|intro|intros|exact|apply|refine|obtain|rcases|rintro|cases|induction|rw|rewrite|change|convert|use|ext|constructor|rfl|filter_upwards|eventually|decide|sorry)\b|(:=|→|←|↔|∀|∃|≤|≥|≠|∧|∨|¬|λ|⟨|⟩|∘|⁻¹|∣|∈|∉|⊆|∪|∩|∑|∏|∫|ℝ|ℂ|ℕ|ℤ|ℚ)/g;

  function highlightLeanLine(raw) {
    const cmIdx = raw.indexOf("--");
    const codePart = cmIdx >= 0 ? raw.slice(0, cmIdx) : raw;
    const cmPart = cmIdx >= 0 ? raw.slice(cmIdx) : "";
    const hi = esc(codePart).replace(LEAN_TOK, (m, kw, tac, sym) =>
      kw ? `<span class="kw">${kw}</span>` : tac ? `<span class="tac">${tac}</span>` : `<span class="sym">${sym}</span>`
    );
    return cmPart ? `${hi}<span class="cm">${esc(cmPart)}</span>` : hi;
  }

  function renderNumberedLean(lines, startIdx, endIdx, hiLine) {
    const parts = [];
    for (let i = startIdx; i < endIdx; i++) {
      const lno = i + 1;
      const cls = lno === hiLine ? "ol-ln hi" : "ol-ln";
      parts.push(`<div class="${cls}" data-ln="${lno}"><span class="ol-lno">${lno}</span><span class="ol-ltxt">${highlightLeanLine(lines[i])}</span></div>`);
    }
    return parts.join("");
  }

  function escapeForLine1(path, content) {
    const e = (s) =>
      s
        .replace(/\\/g, "\\\\")
        .replace(/"/g, '\\"')
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "\\r")
        .replace(/\t/g, "\\t");
    return `("${e(path)}","${e(content)}")`;
  }

  /* ----------------------------------------------------------- Mount Cosmos */
  function mountObservatory(fig, A) {
    const { meta, world, territories, clusters, files, ribbon, bands, landmarks, edges: lmEdges } = A;
    const GH_RAW = `https://raw.githubusercontent.com/${meta.compactRepo}/${meta.compactCommit}/grh-compact/`;
    const GH_BLOB = `https://github.com/${meta.compactRepo}/blob/${meta.compactCommit}/grh-compact/`;
    const GH_ONELINE = `https://github.com/${meta.minimalRepo}/blob/${meta.minimalCommit}/OneLineRH.lean`;
    const filePath = (fi) => "src/" + files[fi][0].replace(/\./g, "/") + ".lean";

    // Indices & reverse imports
    const NF = files.length;
    const NL = landmarks.length;
    const revImps = Array.from({ length: NF }, () => []);
    const fileByMod = new Map();
    const fileByPath = new Map();
    for (let i = 0; i < NF; i++) {
      fileByMod.set(files[i][0], i);
      fileByPath.set(filePath(i), i);
      for (const dep of files[i][12]) revImps[dep].push(i);
    }
    const lmById = new Map();
    const lmsByFi = new Map();
    for (let i = 0; i < NL; i++) {
      lmById.set(landmarks[i].id, i);
      const fi = landmarks[i].fi;
      if (!lmsByFi.has(fi)) lmsByFi.set(fi, []);
      lmsByFi.get(fi).push(i);
    }

    // Exact Line-1 coordinates for Pack <-> Unpack animation
    const PACK_HALF = 1040;
    const packedCoords = files.map((f) => {
      const midCol = 0.5 * (f[10] + f[11]);
      return { x: lerp(-PACK_HALF, PACK_HALF, midCol / meta.lineChars), y: 0 };
    });

    // Quick-jump bar matching #rh-mega's signature bottom pill
    const JUMPS = [
      { id: "main-rh", kind: "lm", label: "Main.lean" },
      { id: "star-ineq", kind: "lm", label: "star_inequality (⋆)" },
      { id: "short-forms", kind: "lm", label: "Thm A · Short" },
      { id: "enough-forms", kind: "lm", label: "Thm B · Enough" },
      { id: "long-forms", kind: "lm", label: "Thm C · Long" },
      { id: "prime-rpow", kind: "lm", label: "8ε Window" },
      { id: "behrend", kind: "lm", label: "Behrend" },
      { id: "pack", kind: "pack", label: "Line 1 (Pack)", amber: true },
    ];

    // Build minimal DOM shell matching #rh-mega
    const body = document.createElement("div");
    body.className = "ol-body";
    body.innerHTML =
      `<div class="ol-stage">` +
        `<div class="ol-ribbon-dock">` +
          `<div class="ol-ribbon-top">` +
            `<div class="ol-ribbon-label">OneLineRH.lean <span>· 1 line · ${fmtInt(meta.lineChars)} chars · ${fmtInt(meta.totalEntries)} files</span></div>` +
            `<div class="ol-ribbon-readout" data-ribbon-readout>Scrub line 1 to inspect exact character columns</div>` +
          `</div>` +
          `<div class="ol-ribbon-wrap" data-ribbon-wrap>` +
            `<canvas class="ol-ribbon-canvas" data-ribbon-canvas aria-label="Interactive 7.28M-char single-line ribbon"></canvas>` +
          `</div>` +
          `<div class="ol-ribbon-ticks">` +
            `<span>col 0 · header</span><span>1M</span><span>2M</span><span>3M</span><span>4M</span><span>5M · Main.lean</span><span>6M · New/</span><span>7.28M · main()</span>` +
          `</div>` +
        `</div>` +
        `<div class="ol-viewport" data-viewport>` +
          `<canvas class="ol-canvas scroll-safe" data-canvas aria-label="Interactive 794-module radial observatory of the compact Riemann Hypothesis proof"></canvas>` +
          `<div class="ol-hud-tl"><b>${fmtInt(meta.srcFiles)}</b><span class="ol-meta-long"> files · <b>${fmtInt(meta.codeLines)}</b> lines · <b>${fmtInt(meta.edges)}</b> imports</span> → <span class="blue">13 lines</span></div>` +
          `<div class="ol-hud-tr">` +
            `<div class="ol-search-wrap" data-search-wrap>` +
              `<button type="button" class="ol-search-toggle" data-open-search aria-label="Search modules">⌕ Search</button>` +
              `<input type="search" class="ol-search" data-search placeholder="Search… (/)" aria-label="Search 794 Lean modules and 45 theorems">` +
              `<button type="button" class="ol-search-close" data-close-search aria-label="Close search">×</button>` +
              `<div class="ol-search-pop" data-search-pop hidden></div>` +
            `</div>` +
            `<button type="button" class="ol-pack-btn" data-pack aria-pressed="false" title="Pack all 794 modules onto physical Line 1 or unpack into radial graph (U)">⇄ Line 1</button>` +
            `<button type="button" class="ol-cascade-btn" data-cascade aria-pressed="false" title="Replay inward verification cascade (Space)">▶ Cascade</button>` +
            `<div class="ol-hud-btns" data-hud-btns>` +
              `<button type="button" class="ol-zoom-read" data-hud="full" hidden title="Reset zoom (0)">1.0×</button>` +
              `<button type="button" data-hud="zin" title="Zoom in (+)">+</button>` +
              `<button type="button" data-hud="zout" title="Zoom out (−)">−</button>` +
              `<button type="button" data-hud="fit" title="Fit selection">Fit</button>` +
              `<button type="button" data-hud="full" title="Reset view (R)">Reset</button>` +
              `<button type="button" data-hud="code" aria-pressed="false" title="Toggle Lean 4 inspector (I)">{ }</button>` +
              `<button type="button" data-hud="fs" title="Fullscreen (F / Esc)">⤢</button>` +
            `</div>` +
          `</div>` +
          `<div class="ol-mob-zoom" aria-label="Zoom controls">` +
            `<button type="button" data-hud="zin" aria-label="Zoom in">+</button>` +
            `<button type="button" data-hud="zout" aria-label="Zoom out">−</button>` +
            `<button type="button" data-hud="full" hidden aria-label="Reset view">↺</button>` +
          `</div>` +
          `<div class="ol-gesture-toast" data-toast aria-hidden="true"></div>` +
          `<div class="ol-sheet-scrim" data-scrim hidden></div>` +
          `<aside class="ol-drawer" data-drawer hidden aria-label="Lean 4 proof and Line-1 inspector"></aside>` +
          `<div class="ol-hud-bot" data-hud-bot>` +
            JUMPS.map(
              (j) =>
                `<button type="button" class="${j.amber ? "amber" : ""}" data-jump="${esc(j.id)}" data-jkind="${j.kind}" aria-pressed="${j.id === "main-rh"}">${esc(j.label)}</button>`
            ).join("") +
          `</div>` +
        `</div>` +
      `</div>` +
      `<p class="ol-foot" data-foot aria-live="polite"></p>` +
      `<button type="button" class="ol-back-pill" data-back-pill hidden>↩ Back to article</button>`;

    fig.insertBefore(body, $("figcaption", fig));
    fig.classList.add("ready");

    const viewport = $("[data-viewport]", body);
    const canvas = $("[data-canvas]", body);
    const ctx = canvas.getContext("2d", { alpha: false });
    const rWrap = $("[data-ribbon-wrap]", body);
    const rCanvas = $("[data-ribbon-canvas]", body);
    const rCtx = rCanvas.getContext("2d");
    const rReadout = $("[data-ribbon-readout]", body);
    const searchWrap = $("[data-search-wrap]", body);
    const searchEl = $("[data-search]", body);
    const searchPop = $("[data-search-pop]", body);
    const searchOpenBtn = $("[data-open-search]", body);
    const searchCloseBtn = $("[data-close-search]", body);
    const packBtn = $("[data-pack]", body);
    const cascadeBtn = $("[data-cascade]", body);
    const hudBtns = $("[data-hud-btns]", body);
    const zoomRead = $(".ol-zoom-read", hudBtns);
    const mobResetBtn = $(".ol-mob-zoom [data-hud='full']", body);
    const toastEl = $("[data-toast]", body);
    const scrimEl = $("[data-scrim]", body);
    const drawerEl = $("[data-drawer]", body);
    const hudBot = $("[data-hud-bot]", body);
    const footEl = $("[data-foot]", body);
    const backPill = $("[data-back-pill]", body);

    const isMobileSheet = () => window.innerWidth <= 720;
    const isCoarsePtr = () => matchMedia("(pointer: coarse)").matches;

    // State
    let T = readTokens();
    let W = 960, H = 600, dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rW = 960, rH = 28;
    let fitK = 0.42;

    const S = {
      fullscreen: false,
      drawerOpen: false,
      drawerWide: false,
      sheetTall: false,
      codeTab: "lean", // 'lean' | 'raw'
      sel: { kind: "lm", idx: lmById.get("main-rh") ?? 0 }, // { kind: 'lm'|'file'|'meta', idx }
      hov: null, // { kind: 'lm'|'file', idx }
      hovRibbon: -1,
      peekFi: -1,
      history: [],
      cam: { x: 0, y: 0, k: 0.42 },
      camTarget: null,
      vel: { x: 0, y: 0 },
      unpackT: 1.0, // 1 = radial cosmos, 0 = packed on Line 1
      unpackTarget: 1.0,
      unpackFrom: 1.0,
      unpackStart: 0,
      unpackAnim: false,
      cascading: false,
      cascadeStart: 0,
      cascadeWave: -1,
      phase: 0,
      backScrollY: null,
      dirtyDom: true,
    };

    const sourceCache = new Map();
    const inflight = new Map();

    // Offscreen nebula glow canvas (baked per theme, matching #rh-mega atmospheric bloom!)
    const NEB_N = 900;
    const NEB_SCALE = NEB_N / (world.radius * 2.5);
    const nebCanvas = document.createElement("canvas");
    nebCanvas.width = NEB_N;
    nebCanvas.height = NEB_N;
    const nebCtx = nebCanvas.getContext("2d");
    let nebTheme = "";

    function ensureNebula() {
      const key = T.dark ? "dark" : "light";
      if (nebTheme === key) return;
      nebTheme = key;
      nebCtx.clearRect(0, 0, NEB_N, NEB_N);
      const half = NEB_N / 2;
      for (const cl of clusters) {
        if (cl[7] === "root") continue;
        const col = T.sectors[territories[cl[1]].color] || T.blue;
        const px = half + cl[4] * NEB_SCALE;
        const py = half + cl[5] * NEB_SCALE;
        const rad = clamp(24 + Math.sqrt(cl[2]) * 14, 28, 92);
        const op = T.dark ? clamp(0.06 + cl[2] * 0.0022, 0.06, 0.19) : clamp(0.032 + cl[2] * 0.0014, 0.03, 0.105);
        const g = nebCtx.createRadialGradient(px, py, 0, px, py, rad);
        g.addColorStop(0, hexAlpha(col, op));
        g.addColorStop(0.55, hexAlpha(col, op * 0.35));
        g.addColorStop(1, hexAlpha(col, 0));
        nebCtx.fillStyle = g;
        nebCtx.beginPath();
        nebCtx.arc(px, py, rad, 0, TWO_PI);
        nebCtx.fill();
      }
      // Subtle center singularity glow behind Main.lean
      const cg = nebCtx.createRadialGradient(half, half, 0, half, half, 72);
      cg.addColorStop(0, hexAlpha(T.blue, T.dark ? 0.18 : 0.10));
      cg.addColorStop(1, hexAlpha(T.blue, 0));
      nebCtx.fillStyle = cg;
      nebCtx.beginPath();
      nebCtx.arc(half, half, 72, 0, TWO_PI);
      nebCtx.fill();
    }

    function filePos(fi) {
      const f = files[fi];
      if (S.unpackT >= 0.999) return { x: f[8], y: f[9] };
      const p = packedCoords[fi];
      const u = easeInOut(S.unpackT);
      return { x: lerp(p.x, f[8], u), y: lerp(p.y, f[9], u) };
    }

    function lmPos(li) {
      const lm = landmarks[li];
      if (S.unpackT >= 0.999) return { x: lm.x, y: lm.y };
      const p = packedCoords[lm.fi];
      const u = easeInOut(S.unpackT);
      return { x: lerp(p.x, lm.x, u), y: lerp(p.y, lm.y, u) };
    }

    function w2s(wx, wy) {
      return { x: W * 0.5 + (wx - S.cam.x) * S.cam.k, y: H * 0.5 + (wy - S.cam.y) * S.cam.k };
    }
    function s2w(sx, sy) {
      return { x: (sx - W * 0.5) / S.cam.k + S.cam.x, y: (sy - H * 0.5) / S.cam.k + S.cam.y };
    }

    let toastTimer = 0;
    function flashToast(msg) {
      toastEl.textContent = msg;
      toastEl.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1900);
    }

    function syncTouchAction() {
      const relZ = S.cam.k / Math.max(0.01, fitK);
      const off = Math.hypot(S.cam.x, S.cam.y) > 28;
      canvas.classList.toggle("scroll-safe", !S.fullscreen && relZ <= 1.12 && isCoarsePtr());
      if (mobResetBtn) mobResetBtn.hidden = !(relZ > 1.12 || off);
      if (zoomRead) {
        const showZ = Math.abs(relZ - 1) > 0.08;
        zoomRead.hidden = !showZ;
        if (showZ) zoomRead.textContent = `${relZ.toFixed(1)}×`;
      }
    }

    function computeFitK() {
      const padX = W < 640 ? 28 : 88;
      const padT = 44, padB = 48;
      const span = world.radius * 2.12;
      return Math.min((W - 2 * padX) / span, (H - padT - padB) / span);
    }

    function resize() {
      const rect = viewport.getBoundingClientRect();
      W = Math.max(300, Math.round(rect.width || 800));
      if (S.fullscreen) {
        const stH = $(".ol-stage", body).clientHeight || window.innerHeight - 24;
        const ribH = $(".ol-ribbon-dock", body).offsetHeight || 62;
        H = Math.max(320, stH - ribH);
      } else {
        const vh = window.innerHeight || 800;
        H = W < 640 ? clamp(Math.round(W * 1.12), 420, Math.round(vh * 0.65)) : clamp(Math.round(W * 0.66), 490, Math.min(640, Math.round(vh * 0.72)));
      }
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";

      const rRect = rWrap.getBoundingClientRect();
      rW = Math.max(240, Math.round(rRect.width || W - 20));
      rH = 28;
      rCanvas.width = Math.round(rW * dpr);
      rCanvas.height = Math.round(rH * dpr);
      rCanvas.style.width = rW + "px";
      rCanvas.style.height = rH + "px";

      const nk = computeFitK();
      if (!S.camTarget && Math.abs(S.cam.k - fitK) < 0.025) S.cam.k = nk;
      fitK = nk;
      syncTouchAction();
      requestDraw();
    }

    function drawerShift() {
      if (!S.drawerOpen || isMobileSheet()) return 0;
      return (S.drawerWide ? Math.min(560, W * 0.52) : 352) * 0.5;
    }

    function fitFull(animate = true) {
      const tgt = { x: 0, y: 0, k: fitK };
      S.vel.x = 0; S.vel.y = 0;
      if (!animate || reducedMotion()) { S.cam = { ...tgt }; S.camTarget = null; }
      else S.camTarget = tgt;
      requestDraw();
    }

    function fitSelection(animate = true) {
      if (!S.sel || S.sel.kind === "meta") { fitFull(animate); return; }
      if (S.sel.kind === "lm" && landmarks[S.sel.idx].id === "main-rh" && !S.drawerOpen) {
        fitFull(animate);
        return;
      }
      const p = S.sel.kind === "lm" ? lmPos(S.sel.idx) : filePos(S.sel.idx);
      const k = clamp(fitK * (S.drawerOpen ? 2.0 : 1.75), fitK, 4.2);
      const tgt = { x: p.x + drawerShift() / k, y: p.y, k };
      S.vel.x = 0; S.vel.y = 0;
      if (!animate || reducedMotion()) { S.cam = { ...tgt }; S.camTarget = null; }
      else S.camTarget = tgt;
      requestDraw();
    }

    function zoomBy(factor, sx = W * 0.5, sy = H * 0.5, instant = false) {
      const base = S.camTarget || S.cam;
      const wx = base.x + (sx - W * 0.5) / base.k;
      const wy = base.y + (sy - H * 0.5) / base.k;
      const nk = clamp(base.k * factor, fitK * 0.75, 6.5);
      const tgt = { x: wx - (sx - W * 0.5) / nk, y: wy - (sy - H * 0.5) / nk, k: nk };
      S.vel.x = 0; S.vel.y = 0;
      if (instant || reducedMotion()) { S.cam = tgt; S.camTarget = null; }
      else S.camTarget = tgt;
      requestDraw();
    }

    /* ----------------------------------------------------------- Source Fetch */
    function loadSource(path) {
      if (sourceCache.has(path)) return Promise.resolve(sourceCache.get(path));
      if (inflight.has(path)) return inflight.get(path);
      const p = fetch(GH_RAW + path)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.text();
        })
        .then((txt) => {
          sourceCache.set(path, txt);
          inflight.delete(path);
          return txt;
        })
        .catch((err) => {
          inflight.delete(path);
          throw err;
        });
      inflight.set(path, p);
      return p;
    }

    /* ----------------------------------------------------------- Selection */
    function pushHistory() {
      if (!S.sel) return;
      const top = S.history[S.history.length - 1];
      if (top && top.kind === S.sel.kind && top.idx === S.sel.idx) return;
      S.history.push({ ...S.sel });
      if (S.history.length > 30) S.history.shift();
    }

    function selectTarget(target, { open = false, fit = true, raw = false, record = true } = {}) {
      if (record) pushHistory();
      S.cascading = false;
      S.cascadeWave = -1;
      cascadeBtn.setAttribute("aria-pressed", "false");
      cascadeBtn.textContent = "▶ Cascade";
      S.sel = target;
      S.peekFi = -1;
      if (raw) S.codeTab = "raw";
      if (open) S.drawerOpen = true;
      S.dirtyDom = true;
      if (fit) fitSelection(true);
      // Prefetch source if drawer is open
      const info = activeInfo();
      if (S.drawerOpen && info && !sourceCache.has(info.path)) {
        loadSource(info.path)
          .then(() => { S.dirtyDom = true; requestDraw(); })
          .catch(() => { S.dirtyDom = true; requestDraw(); });
      }
      requestDraw();
    }

    function activeInfo() {
      if (!S.sel) return null;
      if (S.sel.kind === "lm") {
        const lm = landmarks[S.sel.idx];
        const f = files[lm.fi];
        const path = filePath(lm.fi);
        return {
          kind: "lm",
          fi: lm.fi,
          title: lm.t,
          sub: `${lm.decl} · ${path}:${lm.ln}`,
          desc: lm.desc,
          path,
          col0: f[10],
          col1: f[11],
          codeLines: f[5],
          depth: f[7],
          tier: f[3],
          hiLine: lm.ln,
          excerpt: lm.code,
        };
      }
      if (S.sel.kind === "file") {
        const f = files[S.sel.idx];
        const path = filePath(S.sel.idx);
        return {
          kind: "file",
          fi: S.sel.idx,
          title: f[0],
          sub: `${path} · ${fmtInt(f[4])} lines (${fmtInt(f[5])} code)`,
          desc: f[13] || "Lean 4 module unpacked directly from OneLineRH.lean.",
          path,
          col0: f[10],
          col1: f[11],
          codeLines: f[5],
          depth: f[7],
          tier: f[3],
          hiLine: 0,
          excerpt: null,
        };
      }
      const rItem = ribbon[S.sel.idx];
      return {
        kind: "meta",
        fi: -1,
        title: rItem[0],
        sub: `Support / manifest file · ${fmtInt(rItem[3])} lines`,
        desc: "Embedded project manifest or documentation packed directly into OneLineRH.lean.",
        path: rItem[0],
        col0: rItem[1],
        col1: rItem[2],
        codeLines: rItem[3],
        depth: -1,
        tier: -1,
        hiLine: 0,
        excerpt: null,
      };
    }

    /* ----------------------------------------------------------- Pack / Cascade */
    function setPack(packed) {
      const tgt = packed ? 0.0 : 1.0;
      S.unpackFrom = S.unpackT;
      S.unpackTarget = tgt;
      S.unpackStart = performance.now();
      S.unpackAnim = true;
      packBtn.setAttribute("aria-pressed", String(packed));
      packBtn.textContent = packed ? "⇄ Unpack" : "⇄ Line 1";
      fitFull(true);
      flashToast(packed ? "Packed onto physical Line 1 · 7,279,198 chars" : "Unpacked into 794-module radial cosmos");
      S.dirtyDom = true;
      requestDraw();
    }

    function toggleCascade() {
      if (S.cascading) {
        S.cascading = false;
        S.cascadeWave = -1;
        cascadeBtn.setAttribute("aria-pressed", "false");
        cascadeBtn.textContent = "▶ Cascade";
        requestDraw();
        return;
      }
      if (S.unpackTarget < 0.5) setPack(false);
      S.cascading = true;
      S.cascadeStart = performance.now();
      cascadeBtn.setAttribute("aria-pressed", "true");
      cascadeBtn.textContent = "◼ Stop";
      fitFull(true);
      requestDraw();
    }

    /* ----------------------------------------------------------- Ribbon Draw */
    function ribbonIdxAt(px) {
      const col = clamp((px / rW) * meta.lineChars, 0, meta.lineChars);
      let lo = 0, hi = ribbon.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (col < ribbon[mid][1]) hi = mid - 1;
        else if (col > ribbon[mid][2]) lo = mid + 1;
        else return mid;
      }
      return clamp(lo, 0, ribbon.length - 1);
    }

    function drawRibbon() {
      rCtx.save();
      rCtx.scale(dpr, dpr);
      rCtx.clearRect(0, 0, rW, rH);
      rCtx.fillStyle = T.bg;
      rCtx.fillRect(0, 0, rW, rH);

      const tot = meta.lineChars;
      for (const b of bands) {
        const x0 = (b.col0 / tot) * rW;
        const bw = Math.max(1.2, ((b.col1 - b.col0) / tot) * rW);
        let col = T.sectors.slate;
        if (b.kind === "root") col = T.amber;
        else if (b.sec >= 0 && territories[b.sec]) col = T.sectors[territories[b.sec].color] || T.blue;
        else if (b.kind === "lib") col = T.sectors.teal;
        else if (b.kind === "new") col = T.blue;
        rCtx.fillStyle = col;
        rCtx.globalAlpha = T.dark ? 0.78 : 0.74;
        rCtx.fillRect(x0, 3, Math.max(0.8, bw - 0.5), rH - 6);
      }

      // Main.lean hinge tick
      const mainX = (4967428 / tot) * rW;
      rCtx.globalAlpha = 0.95;
      rCtx.fillStyle = T.amber;
      rCtx.fillRect(mainX - 1.2, 0, 2.4, rH);

      // Selected marker
      const info = activeInfo();
      if (info) {
        const sx0 = (info.col0 / tot) * rW;
        const sw = Math.max(3, ((info.col1 - info.col0) / tot) * rW);
        rCtx.fillStyle = T.fg;
        rCtx.globalAlpha = 0.92;
        rCtx.fillRect(sx0, 0, sw, rH);
      }

      // Hovered ribbon cursor
      if (S.hovRibbon >= 0) {
        const ri = ribbon[S.hovRibbon];
        const hx = ((0.5 * (ri[1] + ri[2])) / tot) * rW;
        rCtx.strokeStyle = T.amber;
        rCtx.lineWidth = 1.6;
        rCtx.globalAlpha = 1;
        rCtx.beginPath();
        rCtx.moveTo(hx, 0);
        rCtx.lineTo(hx, rH);
        rCtx.stroke();
      }
      rCtx.restore();
    }

    /* ----------------------------------------------------------- Stage Draw */
    function drawStage() {
      ensureNebula();
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      const uT = easeInOut(S.unpackT);
      const center = w2s(0, 0);

      // 1. Atmospheric Nebula Bloom (matching #rh-mega)
      if (uT > 0.06) {
        ctx.save();
        ctx.globalAlpha = uT;
        const nebWorld = world.radius * 2.5;
        const sz = nebWorld * S.cam.k;
        ctx.drawImage(nebCanvas, center.x - sz * 0.5, center.y - sz * 0.5, sz, sz);
        ctx.restore();
      }

      // 2. Packed 1-line rail when morphed toward Line 1
      if (uT < 0.55) {
        const pL = w2s(-PACK_HALF - 14, 0);
        const pR = w2s(PACK_HALF + 14, 0);
        const a = clamp((0.55 - uT) / 0.55, 0, 1);
        ctx.save();
        ctx.globalAlpha = a * 0.94;
        ctx.strokeStyle = T.amber;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();

        const xMain = lerp(pL.x, pR.x, 4967428 / meta.lineChars);
        ctx.strokeStyle = T.line2;
        ctx.lineWidth = 1;
        for (const tx of [pL.x, xMain, pR.x]) {
          ctx.beginPath();
          ctx.moveTo(tx, pL.y + 8);
          ctx.lineTo(tx, pL.y + 19);
          ctx.stroke();
        }
        ctx.fillStyle = T.fg;
        ctx.font = `600 12px ${T.mono}`;
        ctx.textAlign = "center";
        ctx.fillText("OneLineRH.lean — 1 physical line · 7,279,198 characters · 807 embedded files", (pL.x + pR.x) * 0.5, pL.y - 34);

        ctx.font = `500 10.5px ${T.mono}`;
        ctx.fillStyle = T.fg3;
        ctx.textAlign = "left";
        ctx.fillText("col 0 · header (260)", pL.x, pL.y + 32);
        ctx.textAlign = "center";
        ctx.fillStyle = T.blue;
        ctx.fillText("Main.lean · col 4.97M", xMain, pL.y - 16);
        ctx.fillStyle = T.fg3;
        ctx.fillText("src/Lib/ (67%) · ← → · src/New/ (32%)", (pL.x + pR.x) * 0.5, pL.y + 32);
        ctx.textAlign = "right";
        ctx.fillText("col 7.28M · main() (707)", pR.x, pL.y + 32);
        ctx.restore();
      }

      // 3. Radial sectors, dashed zero-backflow wall, inner rings
      if (uT > 0.04) {
        ctx.save();
        for (const tb of territories) {
          const col = T.sectors[tb.color] || T.blue;
          ctx.beginPath();
          ctx.arc(center.x, center.y, world.libR[1] * S.cam.k, tb.a0, tb.a1);
          ctx.arc(center.x, center.y, world.libR[0] * S.cam.k, tb.a1, tb.a0, true);
          ctx.closePath();
          ctx.fillStyle = col;
          ctx.globalAlpha = uT * (T.dark ? 0.055 : 0.038);
          ctx.fill();

          // Outer curved-alignment sector rim labels
          const midA = 0.5 * (tb.a0 + tb.a1);
          const lblR = (world.libR[1] + 25) * S.cam.k;
          const lx = center.x + Math.cos(midA) * lblR;
          const ly = center.y + Math.sin(midA) * lblR;
          if (S.cam.k > 0.22 && S.cam.k < 1.85) {
            ctx.save();
            ctx.globalAlpha = uT * 0.86;
            ctx.translate(lx, ly);
            let rot = midA + Math.PI * 0.5;
            if (Math.sin(midA) > 0.05) rot += Math.PI;
            ctx.rotate(rot);
            const rimName = tb.a1 - tb.a0 < 0.44 ? tb.short.split(" & ")[0] : tb.short;
            ctx.font = `600 ${clamp(9.6 * (S.cam.k / fitK), 8.5, 11.5)}px ${T.sans}`;
            ctx.fillStyle = col;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(`${rimName} (${tb.files})`, 0, 0);
            ctx.restore();
          }
        }

        // Dashed Zero-Backflow Firewall between src/Lib and src/New
        ctx.globalAlpha = uT * (T.dark ? 0.44 : 0.36);
        ctx.strokeStyle = T.fg3;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(center.x, center.y, world.wallR * S.cam.k, 0, TWO_PI);
        ctx.stroke();
        ctx.setLineDash([]);

        // Inner concentric halo guides
        ctx.globalAlpha = uT * (T.dark ? 0.15 : 0.13);
        ctx.strokeStyle = T.line2;
        ctx.lineWidth = 1;
        for (const r of [72, 136, 204, 248]) {
          ctx.beginPath();
          ctx.arc(center.x, center.y, r * S.cam.k, 0, TWO_PI);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Active focus module for live bidirectional import arcs
      let activeFi = -1;
      if (S.hov) activeFi = S.hov.kind === "lm" ? landmarks[S.hov.idx].fi : S.hov.idx;
      else if (S.hovRibbon >= 0 && ribbon[S.hovRibbon][6] >= 0) activeFi = ribbon[S.hovRibbon][6];
      else if (S.sel && S.sel.kind !== "meta") {
        const fi = S.sel.kind === "lm" ? landmarks[S.sel.idx].fi : S.sel.idx;
        // Don't dim the entire cosmos on initial Main.lean overview unless drawer is open or user hovered
        if (S.drawerOpen || !(S.sel.kind === "lm" && landmarks[S.sel.idx].id === "main-rh")) activeFi = fi;
      }

      const activeDeps = activeFi >= 0 ? new Set(files[activeFi][12]) : null;
      const activeUsers = activeFi >= 0 ? new Set(revImps[activeFi]) : null;

      // 4. Ambient 1,398 import gossamer web
      if (uT > 0.22) {
        ctx.save();
        ctx.strokeStyle = T.dark ? "rgba(148,163,184,0.085)" : "rgba(40,40,40,0.05)";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        for (let i = 0; i < NF; i++) {
          const imps = files[i][12];
          if (!imps.length) continue;
          const p0 = filePos(i);
          const s0 = w2s(p0.x, p0.y);
          for (let k = 0; k < imps.length; k++) {
            const j = imps[k];
            if (files[i][3] === files[j][3] && (i + j) % 2 === 1 && S.cam.k < fitK * 1.4) continue;
            const p1 = filePos(j);
            const s1 = w2s(p1.x, p1.y);
            ctx.moveTo(s0.x, s0.y);
            ctx.lineTo(s1.x, s1.y);
          }
        }
        ctx.stroke();
        ctx.restore();
      }

      // 5. 50 curated verified spine arcs + animated inward photons (matching #rh-mega!)
      if (uT > 0.25) {
        ctx.save();
        const animatePhotons = !reducedMotion() && uT > 0.9 && activeFi < 0;
        for (let ei = 0; ei < lmEdges.length; ei++) {
          const [u, v] = lmEdges[ei];
          const pu = lmPos(u), pv = lmPos(v);
          const su = w2s(pu.x, pu.y), sv = w2s(pv.x, pv.y);
          const isHot =
            (S.sel && S.sel.kind === "lm" && (S.sel.idx === u || S.sel.idx === v) && activeFi >= 0) ||
            (S.hov && S.hov.kind === "lm" && (S.hov.idx === u || S.hov.idx === v));
          let alpha = uT * (isHot ? 0.92 : activeFi >= 0 ? 0.13 : T.dark ? 0.38 : 0.30);
          if (S.cascading && landmarks[u].d >= S.cascadeWave - 1 && landmarks[u].d <= S.cascadeWave + 3) alpha = 0.92;
          const mx = (su.x + sv.x) * 0.5 + (center.x - (su.x + sv.x) * 0.5) * 0.13;
          const my = (su.y + sv.y) * 0.5 + (center.y - (su.y + sv.y) * 0.5) * 0.13;
          ctx.strokeStyle = isHot && S.sel && S.sel.kind === "lm" && S.sel.idx === v ? T.amber : T.blue;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = isHot ? 2.0 : 1.05;
          ctx.beginPath();
          ctx.moveTo(su.x, su.y);
          ctx.quadraticCurveTo(mx, my, sv.x, sv.y);
          ctx.stroke();

          // Subtle photon travelling from premise u -> conclusion v
          if (animatePhotons && ei % 2 === 0) {
            const pt = (S.phase * 0.28 + ei * 0.173) % 1;
            const [qx, qy] = quadPt(su.x, su.y, mx, my, sv.x, sv.y, pt);
            ctx.fillStyle = T.blue;
            ctx.globalAlpha = 0.72 * Math.sin(pt * Math.PI);
            ctx.beginPath();
            ctx.arc(qx, qy, 1.9, 0, TWO_PI);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // 6. Live bidirectional import arcs for focused module
      if (activeFi >= 0) {
        const pA = filePos(activeFi);
        const sA = w2s(pA.x, pA.y);
        ctx.save();
        ctx.strokeStyle = T.amber;
        ctx.lineWidth = 1.85;
        ctx.globalAlpha = 0.88;
        for (const dep of files[activeFi][12]) {
          const sD = w2s(...Object.values(filePos(dep)));
          const mx = (sA.x + sD.x) * 0.5 + (center.x - (sA.x + sD.x) * 0.5) * 0.16;
          const my = (sA.y + sD.y) * 0.5 + (center.y - (sA.y + sD.y) * 0.5) * 0.16;
          ctx.beginPath();
          ctx.moveTo(sA.x, sA.y);
          ctx.quadraticCurveTo(mx, my, sD.x, sD.y);
          ctx.stroke();
        }
        ctx.strokeStyle = T.blue;
        ctx.lineWidth = 1.85;
        ctx.globalAlpha = 0.88;
        for (const usr of revImps[activeFi]) {
          const sU = w2s(...Object.values(filePos(usr)));
          const mx = (sA.x + sU.x) * 0.5 + (center.x - (sA.x + sU.x) * 0.5) * 0.16;
          const my = (sA.y + sU.y) * 0.5 + (center.y - (sA.y + sU.y) * 0.5) * 0.16;
          ctx.beginPath();
          ctx.moveTo(sA.x, sA.y);
          ctx.quadraticCurveTo(mx, my, sU.x, sU.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 7. All 794 src/ Lean modules as stars
      for (let i = 0; i < NF; i++) {
        const f = files[i];
        const p = filePos(i);
        const s = w2s(p.x, p.y);
        if (s.x < -12 || s.x > W + 12 || s.y < -12 || s.y > H + 12) continue;

        const secCol = T.sectors[territories[f[2]].color] || T.blue;
        const isRoot = f[3] === 0;
        const isNew = f[3] === 1;
        const isAct = i === activeFi;
        const isDep = activeDeps && activeDeps.has(i);
        const isUsr = activeUsers && activeUsers.has(i);

        let r = clamp(1.85 + Math.sqrt(f[5]) * 0.13, 1.9, 5.0) * clamp(S.cam.k / fitK, 0.78, 1.55);
        if (isRoot) r *= 1.38;
        if (isAct) r *= 1.65;
        else if (isDep || isUsr) r *= 1.28;

        let alpha = isNew ? 0.92 : 0.74;
        if (activeFi >= 0 && !isAct && !isDep && !isUsr) alpha = 0.17;

        let waveHot = false;
        if (S.cascading) {
          const d = f[7];
          if (Math.abs(d - S.cascadeWave) < 1.8) { waveHot = true; alpha = 1.0; r *= 1.45; }
          else if (d > S.cascadeWave) alpha = 0.92;
          else alpha = 0.15;
        }

        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, TWO_PI);
        ctx.fillStyle = isAct ? T.fg : isDep ? T.amber : isUsr ? T.blue : waveHot ? T.good : secCol;
        ctx.globalAlpha = alpha;
        ctx.fill();

        if (isAct || waveHot) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, r + 4.5, 0, TWO_PI);
          ctx.strokeStyle = isAct ? T.amber : T.good;
          ctx.lineWidth = 1.6;
          ctx.globalAlpha = 0.86;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // 8. Architectural firewall pill labels drawn cleanly above stars
      if (uT > 0.62 && S.cam.k >= fitK * 0.78 && S.cam.k < 1.45 && activeFi < 0) {
        ctx.save();
        ctx.font = `600 9.5px ${T.mono}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const pill = (txt, py) => {
          const tw = ctx.measureText(txt).width;
          ctx.globalAlpha = uT * 0.92;
          ctx.fillStyle = T.dark ? "rgba(15,15,18,0.88)" : "rgba(255,255,255,0.92)";
          ctx.fillRect(center.x - tw * 0.5 - 7, py - 8, tw + 14, 16);
          ctx.strokeStyle = T.line;
          ctx.lineWidth = 0.75;
          ctx.strokeRect(center.x - tw * 0.5 - 7, py - 8, tw + 14, 16);
          ctx.fillStyle = T.fg2;
          ctx.fillText(txt, center.x, py);
        };
        pill("▲ src/Lib (573) · 0 imports Lib → New", center.y - world.wallR * S.cam.k);
        pill("▼ src/New (219) · 102 bridge imports New → Lib", center.y + world.wallR * S.cam.k);
        ctx.restore();
      }

      // 9. 45 verified landmark nodes + greedy collision-free labels
      if (uT > 0.18) {
        const labelQ = [];
        for (let i = 0; i < NL; i++) {
          const lm = landmarks[i];
          const p = lmPos(i);
          const s = w2s(p.x, p.y);
          if (s.x < -40 || s.x > W + 40 || s.y < -40 || s.y > H + 40) continue;

          const isMain = lm.id === "main-rh";
          const isHot =
            (S.sel && S.sel.kind === "lm" && S.sel.idx === i && (activeFi >= 0 || isMain)) ||
            (S.hov && S.hov.kind === "lm" && S.hov.idx === i) ||
            (activeFi >= 0 && lm.fi === activeFi);

          const col =
            lm.g === "dest" || lm.g === "spine"
              ? T.blue
              : lm.g === "thmA"
                ? T.amber
                : lm.g === "thmB"
                  ? T.sectors.gold
                  : lm.g === "thmC"
                    ? T.sectors.violet
                    : lm.g === "analytic"
                      ? T.sectors.teal
                      : T.good;

          const r = (isMain ? 7.5 : lm.g === "spine" || lm.g === "dest" ? 5.1 : 4.1) * clamp(S.cam.k / fitK, 0.85, 1.45);
          ctx.globalAlpha = uT * (activeFi >= 0 && !isHot && !(activeDeps && activeDeps.has(lm.fi)) && !(activeUsers && activeUsers.has(lm.fi)) ? 0.34 : 0.96);

          ctx.beginPath();
          ctx.arc(s.x, s.y, r + 2.2, 0, TWO_PI);
          ctx.fillStyle = T.bg;
          ctx.fill();
          ctx.strokeStyle = isHot ? T.fg : col;
          ctx.lineWidth = isHot || isMain ? 2.1 : 1.3;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(s.x, s.y, r - 0.5, 0, TWO_PI);
          ctx.fillStyle = col;
          ctx.fill();

          const prio =
            S.hov && S.hov.kind === "lm" && S.hov.idx === i
              ? 110
              : isHot && !isMain
                ? 100
                : isMain
                  ? 90
                  : lm.id === "star-ineq"
                    ? 80
                    : lm.id === "short-forms" || lm.id === "enough-forms" || lm.id === "long-forms"
                      ? 70
                      : lm.id === "new-grh"
                        ? 60
                        : S.cam.k > fitK * 1.45
                          ? 40
                          : 0;

          if (prio > 0 && uT > 0.65) labelQ.push({ lm, s, r, isMain, isHot, prio });
        }

        labelQ.sort((a, b) => b.prio - a.prio);
        const placed = [];
        for (const item of labelQ) {
          const { lm, s, r, isMain, isHot } = item;
          ctx.font = `${isMain || isHot ? 700 : 600} ${isMain ? 11.5 : 10}px ${T.sans}`;
          const tw = ctx.measureText(lm.t).width;
          const bw = tw + 10, bh = 15;
          const dy = s.y - center.y, dx = s.x - center.x;
          const slots = isMain
            ? [[s.x, s.y + r + 11], [s.x, s.y - r - 11]]
            : [
                [s.x, dy >= 0 ? s.y + r + 10 : s.y - r - 10],
                [s.x, dy >= 0 ? s.y - r - 10 : s.y + r + 10],
                [dx >= 0 ? s.x + r + bw * 0.5 + 4 : s.x - r - bw * 0.5 - 4, s.y],
              ];
          let chosen = null;
          for (const [cx, cy] of slots) {
            const box = { x0: cx - bw * 0.5, y0: cy - bh * 0.5, x1: cx + bw * 0.5, y1: cy + bh * 0.5 };
            if (box.y0 < 44 || box.y1 > H - 44) continue;
            let hit = false;
            for (const o of placed) {
              if (box.x0 < o.x1 + 3 && box.x1 > o.x0 - 3 && box.y0 < o.y1 + 2 && box.y1 > o.y0 - 2) { hit = true; break; }
            }
            if (!hit || isHot) { chosen = { cx, cy, box }; break; }
          }
          if (!chosen) continue;
          placed.push(chosen.box);
          ctx.globalAlpha = uT * 0.96;
          ctx.fillStyle = T.dark ? "rgba(15,15,18,0.88)" : "rgba(255,255,255,0.92)";
          ctx.fillRect(chosen.box.x0, chosen.box.y0, bw, bh);
          if (isMain || isHot) {
            ctx.strokeStyle = isHot && !isMain ? T.amber : T.blue;
            ctx.lineWidth = 0.85;
            ctx.strokeRect(chosen.box.x0, chosen.box.y0, bw, bh);
          }
          ctx.fillStyle = isHot ? T.fg : isMain ? T.blue : T.fg2;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(lm.t, chosen.cx, chosen.cy);
        }
        ctx.globalAlpha = 1;
      }

      // 10. Drawer chip hover-spotlight beacon (matching #rh-mega peekPt!)
      if (S.peekFi >= 0) {
        const p = filePos(S.peekFi);
        const s = w2s(p.x, p.y);
        const pulse = 9 + Math.sin(S.phase * 6) * 3;
        ctx.save();
        ctx.beginPath();
        ctx.arc(s.x, s.y, pulse, 0, TWO_PI);
        ctx.strokeStyle = T.amber;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // 11. Hovered raw file tooltip
      if (S.hov && S.hov.kind === "file") {
        const f = files[S.hov.idx];
        const s = w2s(...Object.values(filePos(S.hov.idx)));
        const lbl = `${f[0]} · ${f[5]} lines · col ${fmtInt(f[10])}`;
        ctx.font = `600 10.5px ${T.mono}`;
        const tw = ctx.measureText(lbl).width;
        const bx = clamp(s.x - tw * 0.5 - 6, 8, W - tw - 20);
        const by = clamp(s.y - 26, 44, H - 46);
        ctx.fillStyle = T.dark ? "rgba(15,15,18,0.92)" : "rgba(255,255,255,0.95)";
        ctx.strokeStyle = T.line2;
        ctx.lineWidth = 1;
        ctx.fillRect(bx, by, tw + 12, 19);
        ctx.strokeRect(bx, by, tw + 12, 19);
        ctx.fillStyle = T.fg;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(lbl, bx + 6, by + 9.5);
      }

      ctx.restore();
    }

    /* ----------------------------------------------------------- Drawer & Footer DOM */
    function renderDom() {
      S.dirtyDom = false;
      const info = activeInfo();

      // Update bottom quick-jump active pills
      all("button", hudBot).forEach((b) => {
        const id = b.dataset.jump;
        const active =
          (id === "pack" && S.unpackTarget < 0.5) ||
          (S.sel && S.sel.kind === "lm" && landmarks[S.sel.idx].id === id && S.unpackTarget >= 0.5);
        b.setAttribute("aria-pressed", String(active));
      });

      // Update ribbon readout + status footer
      if (info) {
        rReadout.innerHTML = `<b>${esc(info.path)}</b> <span class="col">· cols ${fmtInt(info.col0)}–${fmtInt(info.col1)} (${fmtInt(info.col1 - info.col0)} chars)</span>`;
        const fi = info.fi;
        const impInfo = fi >= 0 ? ` · <code>${files[fi][12].length}↑ / ${revImps[fi].length}↓</code>` : "";
        footEl.innerHTML =
          `<span><b>${esc(info.title)}</b> — <code>${esc(info.path)}</code> · cols <code>${fmtInt(info.col0)}–${fmtInt(info.col1)}</code>${impInfo}</span>` +
          `<span class="ol-foot-leg"><span><i style="background:var(--ol-amber)"></i>imports</span><span><i style="background:var(--ol-blue)"></i>imported by</span></span>`;
      }

      // Drawer visibility & mobile sheet
      const sheetMode = S.drawerOpen && isMobileSheet();
      drawerEl.hidden = !S.drawerOpen;
      drawerEl.classList.toggle("wide", S.drawerWide);
      drawerEl.classList.toggle("sheet-tall", S.sheetTall);
      scrimEl.hidden = !sheetMode;
      document.body.style.overflow = S.fullscreen || sheetMode ? "hidden" : "";
      const codeBtn = $('[data-hud="code"]', hudBtns);
      if (codeBtn) codeBtn.setAttribute("aria-pressed", String(S.drawerOpen));
      if (!S.drawerOpen || !info) return;

      const fi = info.fi;
      const imps = fi >= 0 ? files[fi][12] : [];
      const usrs = fi >= 0 ? revImps[fi] : [];
      const cached = sourceCache.get(info.path);
      const ghUrl = GH_BLOB + info.path + (info.hiLine ? `#L${info.hiLine}` : "");

      let codeHtml = "";
      if (S.codeTab === "raw") {
        const src = cached != null ? cached : info.excerpt || "";
        const rawStr = src ? escapeForLine1(info.path, src) : "Loading verbatim Line-1 tuple…";
        const slice = rawStr.length > 5000 ? rawStr.slice(0, 5000) + `\n… (+${fmtInt(rawStr.length - 5000)} escaped chars on line 1)` : rawStr;
        codeHtml =
          `<div class="ol-proof-box"><div class="ol-raw-box">` +
            `<span class="ol-raw-meta">OneLineRH.lean · Line 1 · cols ${fmtInt(info.col0)}–${fmtInt(info.col1)} (${fmtInt(info.col1 - info.col0)} chars)</span>\n` +
            `${esc(slice)}` +
          `</div></div>`;
      } else if (cached != null) {
        const lines = cached.split("\n");
        const s0 = info.hiLine > 90 ? Math.max(0, info.hiLine - 35) : 0;
        const e0 = Math.min(lines.length, s0 + 260);
        codeHtml =
          `<div class="ol-proof-box" data-proof-box>` +
            renderNumberedLean(lines, s0, e0, info.hiLine) +
            (e0 < lines.length ? `<div class="ol-proof-status">Showing L${s0 + 1}–${e0} of ${fmtInt(lines.length)} · <a href="${ghUrl}" target="_blank" rel="noopener">full file on GitHub ↗</a></div>` : "") +
          `</div>`;
      } else if (info.excerpt) {
        const lines = info.excerpt.split("\n");
        codeHtml =
          `<div class="ol-proof-box" data-proof-box>` +
            renderNumberedLean(lines, 0, lines.length, 1) +
            (inflight.has(info.path) ? `<div class="ol-proof-status">Fetching full ${esc(info.path)}…</div>` : "") +
          `</div>`;
      } else {
        codeHtml = `<div class="ol-proof-box"><div class="ol-proof-status">${inflight.has(info.path) ? `Loading ${esc(info.path)}…` : `Source unavailable offline. <a href="${ghUrl}" target="_blank" rel="noopener">Open on GitHub ↗</a>`}</div></div>`;
      }

      const tierTag =
        info.tier === 0
          ? `<span class="ol-tag blue">Entry</span>`
          : info.tier === 1
            ? `<span class="ol-tag blue">src/New</span>`
            : info.tier === 2
              ? `<span class="ol-tag good">src/Lib</span>`
              : `<span class="ol-tag">Manifest</span>`;

      drawerEl.innerHTML =
        `<div class="ol-sheet-grab" data-sheet-grab></div>` +
        `<div class="ol-drawer-head">` +
          `<div class="ol-drawer-title">${esc(info.title)}</div>` +
          `<div class="ol-drawer-acts">` +
            (S.history.length ? `<button type="button" class="ol-drawer-btn" data-d-back title="Back ([)">←</button>` : "") +
            `<button type="button" class="ol-drawer-btn" data-drawer-tall aria-pressed="${S.sheetTall}">${S.sheetTall ? "↓" : "↑"}</button>` +
            `<button type="button" class="ol-drawer-btn" data-drawer-wide aria-pressed="${S.drawerWide}" title="Expand drawer (W)">${S.drawerWide ? "⇥" : "⇤"}</button>` +
            `<button type="button" class="ol-drawer-btn" data-d-close aria-label="Close">×</button>` +
          `</div>` +
        `</div>` +
        `<div class="ol-drawer-scroll">` +
          `<div class="ol-drawer-meta">` +
            tierTag +
            `<span class="ol-tag">${fmtInt(info.codeLines)} lines</span>` +
            (info.depth >= 0 ? `<span class="ol-tag">depth ${info.depth}</span>` : "") +
            `<span class="ol-tag amber">col ${fmtInt(info.col0)}</span>` +
          `</div>` +
          `<p class="ol-drawer-desc">${esc(info.desc)}</p>` +
          (imps.length
            ? `<div class="ol-drawer-sec"><span>Imports (${imps.length})</span></div>` +
              `<div class="ol-drawer-links">` +
                imps.slice(0, 16).map((j) => `<button type="button" class="up" data-jump-fi="${j}">${esc(files[j][0].split(".").slice(-2).join("."))}</button>`).join("") +
              `</div>`
            : "") +
          (usrs.length
            ? `<div class="ol-drawer-sec"><span>Imported by (${usrs.length})</span></div>` +
              `<div class="ol-drawer-links">` +
                usrs.slice(0, 16).map((j) => `<button type="button" class="dn" data-jump-fi="${j}">${esc(files[j][0].split(".").slice(-2).join("."))}</button>`).join("") +
              `</div>`
            : "") +
          `<div class="ol-code-bar">` +
            `<div class="ol-code-tabs">` +
              `<button type="button" data-ctab="lean" aria-pressed="${S.codeTab === "lean"}">Lean 4</button>` +
              `<button type="button" class="raw" data-ctab="raw" aria-pressed="${S.codeTab === "raw"}">Raw line 1</button>` +
            `</div>` +
            `<div class="ol-code-mini">` +
              `<button type="button" data-copy>Copy</button>` +
              `<a href="${ghUrl}" target="_blank" rel="noopener">GitHub ↗</a>` +
              `<a href="${GH_ONELINE}" target="_blank" rel="noopener">Line 1 ↗</a>` +
            `</div>` +
          `</div>` +
          codeHtml +
        `</div>`;

      // Scroll highlighted line into view inside proof box
      const hiEl = $(".ol-ln.hi", drawerEl);
      if (hiEl) hiEl.scrollIntoView({ block: "center" });
    }

    /* ----------------------------------------------------------- Hit Testing */
    function hitTest(sx, sy) {
      let best = null, bestD = 17;
      if (S.unpackT > 0.35) {
        for (let i = 0; i < NL; i++) {
          const s = w2s(...Object.values(lmPos(i)));
          const d = Math.hypot(s.x - sx, s.y - sy);
          if (d < bestD) { bestD = d; best = { kind: "lm", idx: i }; }
        }
      }
      if (best) return best;
      bestD = 12;
      for (let i = 0; i < NF; i++) {
        const s = w2s(...Object.values(filePos(i)));
        const d = Math.hypot(s.x - sx, s.y - sy);
        if (d < bestD) { bestD = d; best = { kind: "file", idx: i }; }
      }
      return best;
    }

    /* ----------------------------------------------------------- Animation Loop */
    let rafId = 0, lastTs = 0, dirty = true;
    function requestDraw() {
      dirty = true;
      if (!rafId) rafId = requestAnimationFrame(loop);
    }

    function loop(ts) {
      rafId = 0;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      let keepGoing = false;

      if (!reducedMotion() && S.unpackT > 0.9) {
        S.phase += dt;
        keepGoing = true;
      }

      if (S.unpackAnim) {
        const p = clamp((ts - S.unpackStart) / 860, 0, 1);
        S.unpackT = lerp(S.unpackFrom, S.unpackTarget, p);
        if (p >= 1) { S.unpackT = S.unpackTarget; S.unpackAnim = false; }
        else keepGoing = true;
      }

      if (S.cascading) {
        const p = ((ts - S.cascadeStart) % 6200) / 6200;
        S.cascadeWave = lerp(meta.maxDist + 1, -1, p);
        keepGoing = true;
      }

      if (S.camTarget) {
        const a = 1 - Math.exp(-11 * dt);
        S.cam.x = lerp(S.cam.x, S.camTarget.x, a);
        S.cam.y = lerp(S.cam.y, S.camTarget.y, a);
        S.cam.k = lerp(S.cam.k, S.camTarget.k, a);
        if (Math.abs(S.cam.x - S.camTarget.x) < 0.3 && Math.abs(S.cam.y - S.camTarget.y) < 0.3 && Math.abs(S.cam.k - S.camTarget.k) < 0.001) {
          S.cam = { ...S.camTarget };
          S.camTarget = null;
        } else {
          keepGoing = true;
        }
        syncTouchAction();
      } else if (Math.hypot(S.vel.x, S.vel.y) > 4) {
        S.cam.x += S.vel.x * dt;
        S.cam.y += S.vel.y * dt;
        const drag = Math.exp(-6.5 * dt);
        S.vel.x *= drag;
        S.vel.y *= drag;
        keepGoing = true;
      }

      if (dirty || keepGoing) {
        dirty = false;
        drawRibbon();
        drawStage();
      }
      if (S.dirtyDom) renderDom();
      if (keepGoing) rafId = requestAnimationFrame(loop);
    }

    /* ----------------------------------------------------------- Pointer & Wheel */
    let dragging = false, dragMoved = false, lastX = 0, lastY = 0, downX = 0, downY = 0, lastMoveT = 0;

    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      dragging = true; dragMoved = false;
      downX = lastX = e.clientX; downY = lastY = e.clientY;
      lastMoveT = performance.now();
      S.camTarget = null; S.vel.x = 0; S.vel.y = 0;
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add("dragging");
    });

    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
      if (dragging) {
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        const now = performance.now();
        const dt = Math.max(0.008, (now - lastMoveT) / 1000);
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 4) dragMoved = true;
        S.cam.x -= dx / S.cam.k;
        S.cam.y -= dy / S.cam.k;
        S.vel.x = (-dx / S.cam.k) / dt * 0.45;
        S.vel.y = (-dy / S.cam.k) / dt * 0.45;
        lastX = e.clientX; lastY = e.clientY; lastMoveT = now;
        syncTouchAction();
        requestDraw();
        return;
      }
      const hit = hitTest(sx, sy);
      const changed = (hit?.kind !== S.hov?.kind) || (hit?.idx !== S.hov?.idx);
      if (changed) {
        S.hov = hit;
        canvas.style.cursor = hit ? "pointer" : "grab";
        requestDraw();
      }
    });

    canvas.addEventListener("pointerup", (e) => {
      if (!dragging) return;
      dragging = false;
      canvas.classList.remove("dragging");
      if (!dragMoved) {
        const rect = canvas.getBoundingClientRect();
        const hit = hitTest(e.clientX - rect.left, e.clientY - rect.top);
        if (hit) selectTarget(hit, { open: true, fit: true });
        else if (S.drawerOpen) { S.drawerOpen = false; S.dirtyDom = true; fitFull(true); }
      }
    });

    canvas.addEventListener("pointerleave", () => {
      if (!dragging && S.hov) { S.hov = null; requestDraw(); }
    });

    canvas.addEventListener(
      "wheel",
      (e) => {
        if (!S.fullscreen && !e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 4) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const f = Math.exp(-e.deltaY * 0.0018);
        zoomBy(f, e.clientX - rect.left, e.clientY - rect.top, true);
      },
      { passive: false }
    );

    /* ----------------------------------------------------------- Ribbon Events */
    rWrap.addEventListener("pointermove", (e) => {
      const rect = rCanvas.getBoundingClientRect();
      const idx = ribbonIdxAt(e.clientX - rect.left);
      S.hovRibbon = idx;
      const ri = ribbon[idx];
      rReadout.innerHTML = `<b>${esc(ri[0])}</b> <span class="col">· cols ${fmtInt(ri[1])}–${fmtInt(ri[2])} (${fmtInt(ri[2] - ri[1])} chars)</span>`;
      requestDraw();
    });
    rWrap.addEventListener("pointerleave", () => {
      S.hovRibbon = -1;
      S.dirtyDom = true;
      requestDraw();
    });
    rWrap.addEventListener("click", (e) => {
      const rect = rCanvas.getBoundingClientRect();
      const idx = ribbonIdxAt(e.clientX - rect.left);
      const ri = ribbon[idx];
      if (ri[6] >= 0) {
        const lms = lmsByFi.get(ri[6]);
        selectTarget(lms && lms.length ? { kind: "lm", idx: lms[0] } : { kind: "file", idx: ri[6] }, { open: true, fit: true });
      } else {
        selectTarget({ kind: "meta", idx }, { open: true, fit: false });
      }
    });

    /* ----------------------------------------------------------- HUD & Drawer Events */
    packBtn.addEventListener("click", () => setPack(S.unpackTarget > 0.5));
    cascadeBtn.addEventListener("click", () => toggleCascade());

    hudBot.addEventListener("click", (e) => {
      const b = e.target.closest("[data-jump]");
      if (!b) return;
      const id = b.dataset.jump;
      if (id === "pack") { setPack(S.unpackTarget > 0.5); return; }
      if (S.unpackTarget < 0.5) setPack(false);
      const li = lmById.get(id);
      if (li != null) selectTarget({ kind: "lm", idx: li }, { open: id !== "main-rh", fit: true });
    });

    body.addEventListener("click", (e) => {
      const hb = e.target.closest("[data-hud]");
      if (!hb) return;
      const act = hb.dataset.hud;
      if (act === "zin") zoomBy(1.42);
      else if (act === "zout") zoomBy(1 / 1.42);
      else if (act === "fit") fitSelection(true);
      else if (act === "full") {
        S.cascading = false;
        cascadeBtn.setAttribute("aria-pressed", "false");
        cascadeBtn.textContent = "▶ Cascade";
        if (S.unpackTarget < 0.5) setPack(false);
        S.drawerOpen = false;
        S.sel = { kind: "lm", idx: lmById.get("main-rh") ?? 0 };
        S.dirtyDom = true;
        fitFull(true);
      } else if (act === "code") {
        S.drawerOpen = !S.drawerOpen;
        S.dirtyDom = true;
        const info = activeInfo();
        if (S.drawerOpen && info && !sourceCache.has(info.path)) {
          loadSource(info.path).then(() => { S.dirtyDom = true; requestDraw(); }).catch(() => {});
        }
        if (S.drawerOpen) fitSelection(true);
        requestDraw();
      } else if (act === "fs") {
        S.fullscreen = !S.fullscreen;
        fig.classList.toggle("ol-fullscreen", S.fullscreen);
        hb.textContent = S.fullscreen ? "✕" : "⤢";
        document.body.style.overflow = S.fullscreen ? "hidden" : "";
        setTimeout(() => { resize(); fitFull(false); }, 30);
      }
    });

    drawerEl.addEventListener("click", (e) => {
      const back = e.target.closest("[data-d-back]");
      if (back && S.history.length) { selectTarget(S.history.pop(), { open: true, fit: true, record: false }); return; }
      if (e.target.closest("[data-d-close]")) { S.drawerOpen = false; S.dirtyDom = true; fitFull(true); return; }
      if (e.target.closest("[data-drawer-wide]")) { S.drawerWide = !S.drawerWide; S.dirtyDom = true; fitSelection(true); return; }
      if (e.target.closest("[data-drawer-tall]")) { S.sheetTall = !S.sheetTall; S.dirtyDom = true; return; }
      const tab = e.target.closest("[data-ctab]");
      if (tab) { S.codeTab = tab.dataset.ctab; S.dirtyDom = true; requestDraw(); return; }
      const copy = e.target.closest("[data-copy]");
      if (copy) {
        const info = activeInfo();
        const txt = info ? sourceCache.get(info.path) || info.excerpt || "" : "";
        if (txt && navigator.clipboard) {
          navigator.clipboard.writeText(S.codeTab === "raw" ? escapeForLine1(info.path, txt) : txt).then(() => {
            copy.textContent = "Copied";
            setTimeout(() => { copy.textContent = "Copy"; }, 1200);
          });
        }
        return;
      }
      const jmp = e.target.closest("[data-jump-fi]");
      if (jmp) {
        const fi = Number(jmp.dataset.jumpFi);
        const lms = lmsByFi.get(fi);
        selectTarget(lms && lms.length ? { kind: "lm", idx: lms[0] } : { kind: "file", idx: fi }, { open: true, fit: true });
      }
    });

    drawerEl.addEventListener("pointerover", (e) => {
      const jmp = e.target.closest("[data-jump-fi]");
      if (jmp) { S.peekFi = Number(jmp.dataset.jumpFi); requestDraw(); }
    });
    drawerEl.addEventListener("pointerout", (e) => {
      if (e.target.closest("[data-jump-fi]")) { S.peekFi = -1; requestDraw(); }
    });

    scrimEl.addEventListener("click", () => { S.drawerOpen = false; S.dirtyDom = true; requestDraw(); });

    /* ----------------------------------------------------------- Search */
    function runSearch(q) {
      const s = q.trim().toLowerCase();
      if (!s) { searchPop.hidden = true; return; }
      const hits = [];
      for (let i = 0; i < NL; i++) {
        const lm = landmarks[i];
        if (lm.t.toLowerCase().includes(s) || lm.decl.toLowerCase().includes(s) || lm.mod.toLowerCase().includes(s)) {
          hits.push({ kind: "lm", idx: i, title: lm.t, sub: `${lm.decl} · ${lm.mod}`, tag: "thm" });
        }
      }
      for (let i = 0; i < NF && hits.length < 30; i++) {
        const f = files[i];
        if (f[0].toLowerCase().includes(s) || f[13].toLowerCase().includes(s)) {
          hits.push({ kind: "file", idx: i, title: f[0], sub: `col ${fmtInt(f[10])} · ${f[5]} lines`, tag: f[3] === 2 ? "lib" : "new" });
        }
      }
      if (!hits.length) {
        searchPop.innerHTML = `<div class="ol-search-empty">No modules or theorems match “${esc(q)}”.</div>`;
      } else {
        searchPop.innerHTML = hits
          .slice(0, 20)
          .map(
            (h, idx) =>
              `<button type="button" data-sr="${idx}">` +
                `<span class="sp-k ${h.tag}">${h.tag}</span>` +
                `<span class="sp-txt">${esc(h.title)}<span class="sp-sub">${esc(h.sub)}</span></span>` +
              `</button>`
          )
          .join("");
        searchPop._hits = hits;
      }
      searchPop.hidden = false;
    }

    searchEl.addEventListener("input", () => runSearch(searchEl.value));
    searchEl.addEventListener("focus", () => { if (searchEl.value.trim()) searchPop.hidden = false; });
    searchPop.addEventListener("click", (e) => {
      const row = e.target.closest("[data-sr]");
      if (!row || !searchPop._hits) return;
      const h = searchPop._hits[Number(row.dataset.sr)];
      searchPop.hidden = true;
      searchWrap.classList.remove("open");
      if (S.unpackTarget < 0.5) setPack(false);
      selectTarget({ kind: h.kind, idx: h.idx }, { open: true, fit: true });
    });
    searchOpenBtn.addEventListener("click", () => { searchWrap.classList.add("open"); searchEl.focus(); });
    searchCloseBtn.addEventListener("click", () => { searchWrap.classList.remove("open"); searchPop.hidden = true; });
    document.addEventListener("click", (e) => { if (!searchWrap.contains(e.target)) searchPop.hidden = true; });

    /* ----------------------------------------------------------- Keyboard */
    document.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
        if (e.key === "Escape") { searchPop.hidden = true; searchEl.blur(); }
        return;
      }
      if (e.key === "/") { e.preventDefault(); searchEl.focus(); }
      else if (e.key === "u" || e.key === "U") setPack(S.unpackTarget > 0.5);
      else if (e.key === " " && S.fullscreen) { e.preventDefault(); toggleCascade(); }
      else if (e.key === "i" || e.key === "I") { S.drawerOpen = !S.drawerOpen; S.dirtyDom = true; requestDraw(); }
      else if (e.key === "w" || e.key === "W") { if (S.drawerOpen) { S.drawerWide = !S.drawerWide; S.dirtyDom = true; fitSelection(true); } }
      else if (e.key === "[" && S.history.length) selectTarget(S.history.pop(), { open: true, fit: true, record: false });
      else if (e.key === "f" || e.key === "F") $('[data-hud="fs"]', hudBtns).click();
      else if (e.key === "r" || e.key === "R" || e.key === "0") $('[data-hud="full"]', hudBtns).click();
      else if (e.key === "Escape") {
        if (S.drawerOpen) { S.drawerOpen = false; S.dirtyDom = true; fitFull(true); }
        else if (S.fullscreen) $('[data-hud="fs"]', hudBtns).click();
      }
    });

    /* ----------------------------------------------------------- Prose Action Links */
    backPill.addEventListener("click", () => {
      if (S.backScrollY != null) window.scrollTo({ top: S.backScrollY, behavior: "smooth" });
      backPill.hidden = true;
    });

    document.addEventListener("click", (e) => {
      const a = e.target.closest("a.act[href='#ol-mega']");
      if (!a) return;
      e.preventDefault();
      S.backScrollY = window.scrollY;
      backPill.hidden = false;
      fig.scrollIntoView({ behavior: "smooth", block: "center" });

      if (a.dataset.unpackDemo) { setPack(S.unpackTarget > 0.5); return; }
      if (a.dataset.cascadeDemo) { toggleCascade(); return; }

      const wantRaw = a.dataset.raw === "1";
      if (a.dataset.lm && lmById.has(a.dataset.lm)) {
        if (S.unpackTarget < 0.5) setPack(false);
        selectTarget({ kind: "lm", idx: lmById.get(a.dataset.lm) }, { open: true, fit: true, raw: wantRaw });
      } else if (a.dataset.mod && fileByMod.has(a.dataset.mod)) {
        if (S.unpackTarget < 0.5) setPack(false);
        selectTarget({ kind: "file", idx: fileByMod.get(a.dataset.mod) }, { open: true, fit: true, raw: wantRaw });
      }
    });

    new ResizeObserver(resize).observe(viewport);
    new MutationObserver(() => { T = readTokens(); nebTheme = ""; requestDraw(); }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    resize();
    fitFull(false);
    renderDom();
    requestDraw();
  }

  /* ----------------------------------------------------------- Boot */
  const url = rootFig.dataset.atlas;
  if (!url) return;
  fetch(url)
    .then((r) => r.json())
    .then((A) => mountObservatory(rootFig, A))
    .catch((err) => {
      rootFig.insertAdjacentHTML("afterbegin", `<p class="ol-foot">Could not load atlas (${esc(err.message)}).</p>`);
    });
})();
