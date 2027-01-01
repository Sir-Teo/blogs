/* Unpacking the One-Line Lean Proof of the Riemann Hypothesis
   Six museum-grade interactive visualizations (zero external deps, HiDPI Canvas 2D + custom 3D):
     1. #rm-editions — Four-edition 228x compression + grh/ vs grh-compact/ tactic shift + Live Line-1 X-Ray
     2. #rm-primes   — Real sieved non-split prime error R_M(x), off-line zero trap & quadratic twist avoidance
     3. #rm-squeeze  — 3D Covolume Vise (star_inequality), 4 exact cancellations, sqrt(x) balance & Product Formula
     4. #rm-geometry — Orbitable Phong-lit 3D Behrend Digit Sphere & Wolsey Greedy Covering (Theorem B)
     5. #rm-window   — Gamma-Kernel Window Dodging (deleting PNT), real sieved dips & 9e -> 8e -> 6e ladder
     6. #rm-atlas    — Complete 794-module hierarchical radial observatory, 1,398 imports & Line-1 morph
*/
(function () {
  "use strict";

  const figs = [...document.querySelectorAll("figure.rm-fig")];
  if (!figs.length) return;

  const $ = (s, e = document) => e.querySelector(s);
  const all = (s, e = document) => [...e.querySelectorAll(s)];
  const zh = window.zhT || String;
  const TWO_PI = Math.PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOut = (t) => {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const fmtInt = (n) => Math.round(n).toLocaleString("en-US");
  const fmtCompact = (n) => {
    if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
    if (n >= 1e4) return (n / 1e3).toFixed(1) + "k";
    if (n >= 1e3) return (n / 1e3).toFixed(2) + "k";
    return fmtInt(n);
  };
  const esc = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ----------------------------------------------------------- Color & Canvas helpers */
  const rgbCache = new Map();
  function hexRgb(hex) {
    let hit = rgbCache.get(hex);
    if (hit) return hit;
    const h = (hex || "#0155bf").replace("#", "");
    hit =
      h.length === 3
        ? [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)]
        : [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    rgbCache.set(hex, hit);
    return hit;
  }
  function rgba(hex, a) {
    if (!hex || !hex.startsWith("#")) return hex;
    const [r, g, b] = hexRgb(hex);
    return `rgba(${r},${g},${b},${clamp(a, 0, 1).toFixed(3)})`;
  }
  function shadeRgb(rgb, ndl, spec, dark, alpha = 1) {
    const sh = dark ? 0.44 + ndl * 0.64 : 0.60 + ndl * 0.50;
    const sp = spec * (dark ? 185 : 225);
    const r = clamp(rgb[0] * sh + sp, 0, 255) | 0;
    const g = clamp(rgb[1] * sh + sp, 0, 255) | 0;
    const b = clamp(rgb[2] * sh + sp, 0, 255) | 0;
    return alpha < 0.999 ? `rgba(${r},${g},${b},${alpha.toFixed(3)})` : `rgb(${r},${g},${b})`;
  }

  function readTokens() {
    const cs = getComputedStyle(document.documentElement);
    const g = (k) => (cs.getPropertyValue(k) || "").trim();
    const bg = g("--bg") || "#ffffff";
    const [br, bgc, bb] = hexRgb(bg.startsWith("#") ? bg : "#ffffff");
    const dark = 0.299 * br + 0.587 * bgc + 0.114 * bb < 128;
    return {
      dark,
      bg,
      subtle: g("--bg_code") || (dark ? "#202024" : "#f3f3f2"),
      fg: g("--fg") || (dark ? "#f0efe9" : "#282828"),
      fg2: g("--fg2") || (dark ? "#c4c2bc" : "#504945"),
      fg3: g("--fg3") || (dark ? "#96948e" : "#6b6866"),
      fg4: g("--fg4") || (dark ? "#787671" : "#85827f"),
      line: g("--line") || (dark ? "#2d2d32" : "#e6e5e3"),
      line2: g("--line-2") || (dark ? "#43434a" : "#c8c7c4"),
      blue: g("--accent") || (dark ? "#6ea8ff" : "#0155bf"),
      azure: g("--brand-azure") || (dark ? "#60a5fa" : "#0387e7"),
      good: g("--good") || (dark ? "#34d399" : "#087353"),
      amber: g("--amber") || (dark ? "#f6bd4b" : "#8a5700"),
      gold: g("--brand-amber") || (dark ? "#facc55" : "#d98806"),
      bad: g("--bad") || (dark ? "#f87171" : "#ad2111"),
      purple: g("--purple") || (dark ? "#c084fc" : "#8f3f71"),
      teal: dark ? "#2dd4bf" : "#0f7f82",
      sectors: {
        blue: dark ? "#6ea8ff" : "#0155bf",
        teal: dark ? "#2dd4bf" : "#0f7f82",
        amber: dark ? "#f6bd4b" : "#8a5700",
        orange: dark ? "#fb923c" : "#c25614",
        gold: dark ? "#facc55" : "#7a6a00",
        good: dark ? "#34d399" : "#087353",
        violet: dark ? "#a78bfa" : "#7c4dff",
        slate: dark ? "#94a3b8" : "#64748b",
      },
      sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      mono: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    };
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
  }

  function haloText(ctx, text, x, y, fill, halo, align = "left", font = null, baseline = "middle") {
    ctx.save();
    if (font) ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = halo;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  // Break text into lines that fit maxW in the context's current font.
  function wrapLines(ctx, text, maxW) {
    text = zh(text);
    const lines = [];
    let line = "";
    // Chinese has no spaces between words, so it may break after any character.
    if (/[\u3400-\u9fff]/.test(text)) {
      for (const piece of text.match(/(?:[\u3400-\u9fff]|[^\s\u3000-\u9fff\uff00-\uffef]+)[、。，：；]*\s*/g)) {
        if (line && ctx.measureText(line + piece.trimEnd()).width > maxW) { lines.push(line.trimEnd()); line = piece; }
        else line += piece;
      }
      return line ? [...lines, line.trimEnd()] : lines;
    }
    for (const word of text.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxW) { lines.push(line); line = word; }
      else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  function setupCanvas(canvas, cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.max(1, Math.round(cssW * dpr));
    const ph = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function quadPt(ax, ay, cx, cy, bx, by, t) {
    const u = 1 - t;
    return [u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by];
  }

  /* ----------------------------------------------------------- Lean 4 & Raw Escape Highlighter */
  const LEAN_TOK =
    /\b(import|open|namespace|end|section|variable|universe|set_option|theorem|lemma|def|abbrev|structure|inductive|class|instance|noncomputable|private|protected|axiom|where|let|have|show|from|fun|match|with|if|then|else|do|return|for|in|mut|by|calc|suffices|deriving|extends|attribute)\b|\b(grind|grw|aesop|fun_prop|field|field_simp|bound|lia|ring|ring_nf|linarith|nlinarith|omega|positivity|norm_num|simp|simp_all|simpa|dsimp|push_neg|contrapose|gcongr|congr|intro|intros|exact|apply|refine|obtain|rcases|rintro|cases|induction|rw|rewrite|change|convert|use|ext|constructor|rfl|filter_upwards|eventually|decide|sorry)\b|(:=|→|←|↔|∀|∃|≤|≥|≠|∧|∨|¬|λ|⟨|⟩|∘|⁻¹|∣|∈|∉|⊆|∪|∩|∑|∏|∫|ℝ|ℂ|ℕ|ℤ|ℚ)/g;

  function highlightLean(src) {
    return src
      .split("\n")
      .map((raw) => {
        const cmIdx = raw.indexOf("--");
        const codePart = cmIdx >= 0 ? raw.slice(0, cmIdx) : raw;
        const cmPart = cmIdx >= 0 ? raw.slice(cmIdx) : "";
        const hi = esc(codePart).replace(LEAN_TOK, (m, kw, tac, sym) =>
          kw ? `<span class="kw">${kw}</span>` : tac ? `<span class="tac">${tac}</span>` : `<span class="sym">${sym}</span>`
        );
        return cmPart ? `${hi}<span class="cm">${esc(cmPart)}</span>` : hi;
      })
      .join("\n");
  }

  function highlightRawEscapes(src) {
    return esc(src).replace(/(\\[nrt\\"]|\\x[0-9a-fA-F]{2}|\\u[0-9a-fA-F]{4})/g, '<span class="esc">$1</span>');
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

  /* ----------------------------------------------------------- Registry for prose action links */
  const REGISTRY = new Map();
  const ASKED = new Map(); // commands from links pressed before the figure was built
  // The list of files is used by figures 1 and 6, and the text of a file by both as well
  const atlasHost = document.querySelector("[data-atlas]");
  let atlasPromise = null;
  function loadAtlas() {
    if (!atlasHost) return null;
    return (atlasPromise = atlasPromise || fetch(atlasHost.dataset.atlas).then((r) => {
      if (!r.ok) throw new Error("Failed to load " + atlasHost.dataset.atlas);
      return r.json();
    }));
  }
  const srcPath = (mod) => "src/" + mod.replace(/\./g, "/") + ".lean";
  const leanFiles = new Map(); // path -> promise of its text, or of null
  function fetchLean(meta, path) {
    if (!leanFiles.has(path)) {
      leanFiles.set(path, fetch(`https://raw.githubusercontent.com/${meta.compactRepo}/${meta.compactCommit}/grh-compact/${path}`)
        .then((r) => (r.ok ? r.text() : null)).catch(() => null)
        .then((txt) => { if (txt === null) leanFiles.delete(path); return txt; }));
    }
    return leanFiles.get(path);
  }
  function register(id, run) {
    REGISTRY.set(id, run);
    setTimeout(() => { if (ASKED.has(id)) { run(ASKED.get(id)); ASKED.delete(id); } });
  }
  const REDRAWS = [];

  function triggerRedrawAll() {
    for (const fn of REDRAWS) fn();
  }
  new MutationObserver(triggerRedrawAll).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  document.addEventListener("click", (ev) => {
    const link = ev.target.closest("a.act[data-fig]");
    if (!link) return;
    ev.preventDefault();
    const fid = link.dataset.fig;
    const targetFig = document.getElementById(fid);
    const handler = REGISTRY.get(fid);
    if (targetFig) {
      targetFig.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
    }
    if (!link.dataset.cmd) return;
    const cmd = JSON.parse(link.dataset.cmd);
    if (handler) handler(cmd); else ASKED.set(fid, cmd);
  });

  /* ==========================================================================
     FIGURE 1 (#rm-editions): 228x Compression, Tactic Engine & Line-1 X-Ray
     ========================================================================== */
  function mountFig1(fig, D) {
    const shell = document.createElement("div");
    shell.className = "rm-shell";
    shell.innerHTML =
      `<div class="rm-bar">` +
        `<div class="rm-bar-group">` +
          `<div class="rm-pills" data-tabs>` +
            `<button type="button" data-tab="xray" aria-pressed="true">Inside the line</button>` +
            `<button type="button" data-tab="compression" aria-pressed="false">What got shorter</button>` +
          `</div>` +
        `</div>` +
      `</div>` +
      `<div class="rm-legend" data-legend></div>` +
      `<div class="rm-canvas-wrap" data-comp-wrap><canvas class="rm-canvas" data-comp-canvas aria-label="Four-edition line counts and Lean 4.35 tactic density shift"></canvas></div>` +
      `<div class="rm-xray-pane" data-xray-pane hidden>` +
        `<div class="rm-xray-head">` +
          `<div class="rm-xray-title">OneLineRH.lean <span>· 1 line · ${fmtInt(D.oneLine.lineChars)} characters</span></div>` +
        `</div>` +
        `<div class="rm-ribbon-box" data-ribbon-box><canvas class="rm-canvas" data-ribbon-canvas role="slider" tabindex="0" aria-label="Place on the line" aria-valuemin="0" aria-valuemax="${D.oneLine.lineChars}"></canvas></div>` +
        `<div class="rm-here" aria-live="polite"><b data-here-name></b><span data-here-col></span><p data-here-what></p></div>` +
        `<div class="rm-xray-jumps" data-xray-jumps></div>` +
        `<div class="rm-code-split">` +
          `<div class="rm-code-card">` +
            `<div class="rm-code-card-head"><span>On the line</span><span class="tag" data-raw-tag></span></div>` +
            `<pre class="rm-code-pre wrap" data-raw-pre></pre>` +
          `</div>` +
          `<div class="rm-code-card">` +
            `<div class="rm-code-card-head"><span>Unpacked</span><span class="tag" data-dec-tag></span></div>` +
            `<pre class="rm-code-pre" data-dec-pre></pre>` +
          `</div>` +
        `</div>` +
      `</div>` +
      `<div class="rm-metrics" data-metrics></div>` +
      `<div class="rm-takeaway" data-takeaway></div>`;

    fig.insertBefore(shell, $("figcaption", fig));

    const tabBtns = all("[data-tabs] button", shell);
    const legendEl = $("[data-legend]", shell);
    const compWrap = $("[data-comp-wrap]", shell);
    const compCanvas = $("[data-comp-canvas]", shell);
    const xrayPane = $("[data-xray-pane]", shell);
    const ribbonBox = $("[data-ribbon-box]", shell);
    const ribbonCanvas = $("[data-ribbon-canvas]", shell);
    const xrayJumps = $("[data-xray-jumps]", shell);
    const hereName = $("[data-here-name]", shell), hereCol = $("[data-here-col]", shell), hereWhat = $("[data-here-what]", shell);
    const rawPre = $("[data-raw-pre]", shell);
    const rawTag = $("[data-raw-tag]", shell);
    const decTag = $("[data-dec-tag]", shell);
    const decPre = $("[data-dec-pre]", shell);
    const metricsEl = $("[data-metrics]", shell);
    const takeawayEl = $("[data-takeaway]", shell);

    const state = {
      tab: "xray",
      hovEd: -1,
      hovTac: -1,
      cpIdx: 3, // the checkpoint shown, src/Main.lean at first; -1 for any other file
      col: 0, // place of the marker on the line
      file: null, // the file there, when it is not a checkpoint
    };

    const cps = D.oneLine.checkpoints;
    const CP_NAMES = { header: "First characters", challenge: "Challenge.lean", main: "src/Main.lean", "new-main": "src/New/Main.lean", trailer: "Last characters" };
    const CP_WHAT = {
      header: "A comment, and the start of a list of file names and contents.",
      main: "Where the proof starts: 13 lines that state the five theorems.",
      challenge: "The empty specification that a checker compares the proof with. This is where the word sorry appears.",
      "new-main": "The main argument, in 204 lines.",
      statements: "The statements that the proof is checked against.",
      trailer: "A small program that writes every file in the list to disk.",
    };
    xrayJumps.innerHTML = cps
      .map((c, i) => (CP_NAMES[c.id] ? `<button type="button" data-cp="${i}" aria-pressed="${i === state.cpIdx}">${CP_NAMES[c.id]}</button>` : ""))
      .join("");

    // Names, places and one-line descriptions of the 794 source files, in the order of the line
    let onLine = null, atlas = null;
    (loadAtlas() || Promise.reject()).then((A) => {
      atlas = A;
      onLine = A.files.map((f, fi) => ({ fi, path: srcPath(f[0]), col0: f[10], col1: f[11], lines: f[4], what: f[13] })).sort((a, b) => a.col0 - b.col0);
      if (state.tab === "xray") showPlace();
    }).catch(() => {}); // without it the marker still goes from checkpoint to checkpoint
    const cpBtns = all("button", xrayJumps);

    function setLegend() {
      if (state.tab === "compression") {
        legendEl.innerHTML =
          `<span><i class="rm-dot sq" style="background:var(--rm-blue)"></i>Compact grh-compact/ (76k lines · 8ε)</span>` +
          `<span><i class="rm-dot sq" style="background:var(--fg4)"></i>Readable grh/ (300k lines · 6ε)</span>` +
          `<span><i class="rm-dot sq" style="background:var(--rm-amber)"></i>Original Nov 20 (17.4M lines · 9ε)</span>` +
          `<span><i class="rm-dot sq" style="background:var(--rm-good)"></i>OneLineRH.lean (1 physical line)</span>`;
      } else {
        legendEl.innerHTML = "";
      }
    }

    function updateFooter() {
      if (state.tab === "compression") {
        const rd = D.audit.readable, cp = D.audit.compact;
        metricsEl.innerHTML =
          `<div class="rm-metric-row">` +
            `<span class="rm-kv"><span class="k">Total shrink</span><span class="v blue">228× (17.4M → 76.1k)</span></span>` +
            `<span class="rm-kv"><span class="k">grh → compact</span><span class="v">3.94× fewer lines</span></span>` +
            `<span class="rm-kv"><span class="k">PNT modules</span><span class="v good">${rd.pnt_code_lines} → 0 lines</span></span>` +
            `<span class="rm-kv"><span class="k">Mean line width</span><span class="v">${rd.mean_code_line_len} → ${cp.mean_code_line_len} ch</span></span>` +
          `</div>`;
        takeawayEl.innerHTML =
          `<strong>Two steps.</strong> Writing the proof again from scratch made it 58 times shorter. Leaning harder on Lean’s automatic tactics, and dropping the 885 lines of the Prime Number Theorem, made it another 3.94 times shorter. On the right, a hollow dot is the readable version and a filled one the compact version.`;
      } else {
        metricsEl.innerHTML = "";
        takeawayEl.innerHTML =
          `<strong>Drag along the line.</strong> It is a Lean script that unpacks itself. It holds all 807 files as quoted text, in alphabetical order, so <code>src/Main.lean</code>, where the proof starts, sits between the background files (<code>src/Lib/</code>) and the proof files (<code>src/New/</code>).`;
      }
    }

    function showPlace() {
      const c = state.file || cps[state.cpIdx], known = onLine && onLine.find((f) => f.path === c.path);
      hereName.textContent = c.path;
      hereCol.textContent = zh(`characters ${fmtInt(c.col0)} to ${fmtInt(c.col1)}`);
      hereWhat.textContent = (state.file ? c.what : CP_WHAT[c.id]) || (known && known.what) || "";
      ribbonCanvas.setAttribute("aria-valuenow", Math.round(state.col));
      ribbonCanvas.setAttribute("aria-valuetext", c.path);
    }

    function selectCheckpoint(idx) {
      state.cpIdx = clamp(idx, 0, cps.length - 1);
      state.file = null;
      cpBtns.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.cp === state.cpIdx)));
      const c = cps[state.cpIdx];
      state.col = 0.5 * (c.col0 + c.col1);
      rawTag.textContent = zh(`${fmtInt(c.span)} characters`);
      decTag.textContent = c.lines === 1 ? "1 line" : zh(`${fmtInt(c.lines)} lines`);
      rawPre.innerHTML = highlightRawEscapes(c.rawSnippet);
      decPre.innerHTML = highlightLean(c.decodedSnippet);
      rawPre.scrollTop = decPre.scrollTop = 0;
      drawRibbon();
      showPlace();
    }

    // Any other file: its name and description at once, its text from the repository once the marker rests
    let restTimer = 0;
    function selectFile(f) {
      const at = cps.findIndex((c) => c.path === f.path);
      if (at >= 0) { if (at !== state.cpIdx) selectCheckpoint(at); return; }
      if (state.file === f) return;
      state.file = f;
      state.cpIdx = -1;
      state.col = 0.5 * (f.col0 + f.col1);
      cpBtns.forEach((b) => b.setAttribute("aria-pressed", "false"));
      rawTag.textContent = zh(`${fmtInt(f.col1 - f.col0)} characters`);
      decTag.textContent = zh(`${fmtInt(f.lines)} lines`);
      rawPre.textContent = decPre.textContent = "…";
      drawRibbon();
      showPlace();
      clearTimeout(restTimer);
      restTimer = setTimeout(() => fetchLean(atlas.meta, f.path).then((src) => {
        if (state.file !== f) return;
        if (src === null) { rawPre.textContent = ""; decPre.textContent = zh("This file could not be loaded from GitHub."); return; }
        rawPre.innerHTML = highlightRawEscapes(escapeForLine1(f.path, src.slice(0, 2400)) + (src.length > 2400 ? " …" : ""));
        decPre.innerHTML = highlightLean(src.split("\n").slice(0, 60).join("\n"));
        rawPre.scrollTop = decPre.scrollTop = 0;
      }), 250);
    }

    function drawCompression() {
      const T = readTokens();
      const W = Math.max(300, compWrap.clientWidth || 860);
      const stacked = W < 650;
      const H = stacked ? 560 : 350;
      compWrap.style.height = H + "px";
      const ctx = setupCanvas(compCanvas, W, H);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      const splitX = stacked ? W : Math.round(W * 0.49);

      // Vertical divider
      if (!stacked) {
        ctx.strokeStyle = T.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(splitX + 0.5, 14);
        ctx.lineTo(splitX + 0.5, H - 14);
        ctx.stroke();
      } else {
        ctx.strokeStyle = T.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(16, 260.5);
        ctx.lineTo(W - 16, 260.5);
        ctx.stroke();
      }

      // ---- LEFT PANE: Four Editions (Log10 line scale)
      const lx0 = 18, lx1 = (stacked ? W : splitX) - 18;
      const ly0 = 18, ly1 = stacked ? 248 : H - 18;
      ctx.fillStyle = T.fg;
      ctx.font = `600 12.5px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(stacked ? "Four editions of the proof (lines, log scale)" : "Four editions of the proof (log scale, code vs. physical lines)", lx0, ly0);

      const eds = D.editions;
      const barX0 = lx0 + 4;
      const barX1 = lx1 - 12;
      const maxLog = Math.log10(20_000_000);
      const rowTop = ly0 + 30;
      const rowH = (ly1 - rowTop - 22) / eds.length;

      // Subtle vertical log gridlines (1, 10^2, 10^4, 10^6, 10^7)
      ctx.font = `500 10px ${T.mono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const exp of [0, 2, 4, 6, 7]) {
        const gx = lerp(barX0, barX1, exp / maxLog);
        ctx.strokeStyle = rgba(T.fg4, 0.14);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gx, rowTop - 4);
        ctx.lineTo(gx, ly1 - 18);
        ctx.stroke();
        ctx.fillStyle = T.fg4;
        ctx.fillText(exp === 0 ? "1" : `10^${exp}`, gx, ly1 - 14);
      }

      const edColors = [T.amber, T.fg3, T.blue, T.good];
      eds.forEach((ed, i) => {
        const y = rowTop + i * rowH;
        const val = ed.id === "oneline" ? ed.physical_lines : ed.code_lines;
        const frac = Math.max(0.018, Math.log10(Math.max(1, val)) / maxLog);
        const bw = (barX1 - barX0) * frac;
        const isHov = state.hovEd === i;
        const col = edColors[i];

        // Title line above bar
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = isHov ? col : T.fg;
        ctx.font = `600 11.5px ${T.sans}`;
        ctx.fillText(stacked ? ed.label.replace("Compact ", "") : ed.label, barX0, y + 12);

        // Exponent badge right-aligned
        ctx.textAlign = "right";
        ctx.font = `600 10.5px ${T.mono}`;
        ctx.fillStyle = col;
        const badge =
          ed.id === "oneline"
            ? `1 line · 7.28M chars`
            : `${fmtCompact(ed.code_lines)} lines · ${ed.exponent}`;
        ctx.fillText(badge, barX1, y + 12);

        // Track
        const by = y + 18;
        const bh = Math.min(18, Math.max(12, rowH - 30));
        rrect(ctx, barX0, by, barX1 - barX0, bh, 5);
        ctx.fillStyle = rgba(T.fg4, 0.10);
        ctx.fill();

        // Filled bar
        rrect(ctx, barX0, by, Math.max(8, bw), bh, 5);
        ctx.fillStyle = isHov ? col : rgba(col, ed.id === "compact" || ed.id === "oneline" ? 0.90 : 0.72);
        ctx.fill();

        // Reduction callout inside/beside bar
        ctx.font = `600 10px ${T.mono}`;
        ctx.textBaseline = "middle";
        const note =
          ed.id === "original"
            ? "175,187 files · baseline"
            : ed.id === "readable"
            ? `58× smaller · ${ed.src_files} files`
            : ed.id === "compact"
            ? `228× smaller · ${ed.src_files} files`
            : `packs 807 files onto line 1`;
        if (bw > 150) {
          ctx.textAlign = "left";
          ctx.fillStyle = "#ffffff";
          ctx.fillText(note, barX0 + 8, by + bh * 0.5 + 0.5);
        } else {
          ctx.textAlign = "left";
          ctx.fillStyle = T.fg2;
          ctx.fillText(note, barX0 + Math.max(8, bw) + 8, by + bh * 0.5 + 0.5);
        }
      });

      // ---- RIGHT PANE: Tactic Density Jump (grh/ -> grh-compact/, calls per 1k code lines)
      const rx0 = stacked ? 18 : splitX + 20;
      const rx1 = W - 18;
      const ry0 = stacked ? 274 : 18;
      const ry1 = H - 18;

      ctx.fillStyle = T.fg;
      ctx.font = `600 12.5px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(stacked ? "Tactics per 1k lines (grh/ → grh-compact/)" : "Tactic density per 1k code lines (grh/ → grh-compact/)", rx0, ry0);

      // Show the 8 non-simp tactics on a clean shared axis + simp callout at bottom so scale isn't crushed!
      const tacs = D.tactics.filter((t) => t.key !== "simp");
      const simpRow = D.tactics.find((t) => t.key === "simp");
      const lblW = 84;
      const multW = 46;
      const gx0 = rx0 + lblW;
      const gx1 = rx1 - multW;
      const maxVal = 40;
      const tTop = ry0 + 28;
      const tBot = ry1 - 38;
      const tRowH = (tBot - tTop) / tacs.length;

      // Axis ticks
      ctx.font = `500 10px ${T.mono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const tick of [0, 10, 20, 30, 40]) {
        const x = lerp(gx0, gx1, tick / maxVal);
        ctx.strokeStyle = rgba(T.fg4, 0.14);
        ctx.beginPath();
        ctx.moveTo(x, tTop - 4);
        ctx.lineTo(x, tBot);
        ctx.stroke();
        ctx.fillStyle = T.fg4;
        ctx.fillText(`${tick}/k`, x, tBot + 4);
      }

      tacs.forEach((tc, i) => {
        const cy = tTop + (i + 0.5) * tRowH;
        const xR = lerp(gx0, gx1, clamp(tc.readablePerK / maxVal, 0, 1));
        const xC = lerp(gx0, gx1, clamp(tc.compactPerK / maxVal, 0, 1));
        const isHov = state.hovTac === i;

        if (isHov) {
          rrect(ctx, rx0 - 4, cy - tRowH * 0.45, rx1 - rx0 + 8, tRowH * 0.9, 6);
          ctx.fillStyle = rgba(T.blue, 0.08);
          ctx.fill();
        }

        // Label
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.font = `${isHov ? "600" : "500"} 11px ${T.mono}`;
        ctx.fillStyle = isHov ? T.blue : T.fg2;
        ctx.fillText(tc.label, gx0 - 10, cy);

        // Connector dumbbell line
        ctx.strokeStyle = rgba(T.blue, isHov ? 0.95 : 0.55);
        ctx.lineWidth = isHov ? 3 : 2.2;
        ctx.beginPath();
        ctx.moveTo(xR, cy);
        ctx.lineTo(xC, cy);
        ctx.stroke();

        // Readable dot (hollow gray)
        ctx.beginPath();
        ctx.arc(xR, cy, 3.8, 0, TWO_PI);
        ctx.fillStyle = T.bg;
        ctx.fill();
        ctx.strokeStyle = T.fg3;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Compact dot (filled blue)
        ctx.beginPath();
        ctx.arc(xC, cy, isHov ? 5.2 : 4.4, 0, TWO_PI);
        ctx.fillStyle = tc.mult >= 6 ? T.blue : T.teal;
        ctx.fill();

        // Multiplier badge
        ctx.textAlign = "right";
        ctx.font = `600 10.5px ${T.mono}`;
        ctx.fillStyle = tc.mult >= 6 ? T.blue : T.fg2;
        ctx.fillText(`${tc.mult.toFixed(1)}×`, rx1, cy);
      });

      // Footnote for simp (off-scale) + hover detail
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.font = `500 10.5px ${T.mono}`;
      ctx.fillStyle = T.fg3;
      if (state.hovTac >= 0) {
        const tc = tacs[state.hovTac];
        ctx.fillStyle = T.blue;
        ctx.fillText(
          `${tc.label}: ${fmtInt(tc.readableTotal)} calls (${tc.readablePerK}/k) in grh/ → ${fmtInt(tc.compactTotal)} (${tc.compactPerK}/k) in compact`,
          rx0,
          ry1 - 2
        );
      } else if (simpRow) {
        ctx.fillText(
          `Also: simp ${Math.round(simpRow.readablePerK)}→${Math.round(simpRow.compactPerK)}/k (${simpRow.mult}×) · PNT 885→0 lines`,
          rx0,
          ry1 - 2
        );
      }
    }

    function drawRibbon() {
      const T = readTokens();
      const W = Math.max(260, ribbonBox.clientWidth || 840);
      const H = 78;
      const ctx = setupCanvas(ribbonCanvas, W, H);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      const tot = D.oneLine.lineChars;
      const rng = D.oneLine.ranges;
      const segs = [
        { k: "header", r: rng.header, col: T.good, lbl: "header" },
        { k: "meta", r: rng.metaPrefix, col: T.fg4, lbl: "meta" },
        { k: "lib", r: rng.srcLib, col: T.teal, lbl: "src/Lib/ · 67.0% (573 files)", less: "src/Lib/" },
        { k: "main", r: rng.srcMain, col: T.blue, lbl: "Main" },
        { k: "new", r: rng.srcNew, col: T.amber, lbl: "src/New/ · 31.7% (219 files)", less: "src/New/" },
        { k: "stmts", r: rng.srcStatements, col: T.blue, lbl: "Stmts" },
        { k: "trailer", r: rng.trailer, col: T.good, lbl: "main()" },
      ];

      const barY = 16, barH = 36;
      for (const s of segs) {
        const x0 = (s.r[0] / tot) * W;
        const x1 = Math.max(x0 + 2.5, (s.r[1] / tot) * W);
        ctx.fillStyle = rgba(s.col, s.k === "lib" || s.k === "new" ? 0.24 : 0.85);
        ctx.fillRect(x0, barY, x1 - x0, barH);
        ctx.fillStyle = s.col;
        ctx.fillRect(x0, barY, x1 - x0, 3);
        ctx.font = `600 10.5px ${T.mono}`;
        const name = ctx.measureText(s.lbl).width + 16 < x1 - x0 ? s.lbl : s.less;
        if (name && ctx.measureText(name).width + 8 < x1 - x0) {
          ctx.fillStyle = T.fg;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(name, 0.5 * (x0 + x1), barY + barH * 0.55);
        }
      }

      // Tick markers along bottom
      ctx.font = `500 9.5px ${T.mono}`;
      ctx.fillStyle = T.fg3;
      ctx.textBaseline = "top";
      for (const [colVal, lbl] of [
        [0, "0"],
        [1e6, "1M"],
        [2e6, "2M"],
        [3e6, "3M"],
        [4e6, "4M"],
        [4967428, W < 650 ? "Main" : "Main (4.97M)"],
        [6e6, "6M"],
        [tot, "7.28M"],
      ]) {
        const x = (colVal / tot) * W;
        ctx.strokeStyle = rgba(T.fg4, 0.35);
        ctx.beginPath();
        ctx.moveTo(x, barY + barH);
        ctx.lineTo(x, barY + barH + 4);
        ctx.stroke();
        ctx.textAlign = colVal === 0 ? "left" : colVal === tot ? "right" : "center";
        ctx.fillText(lbl, clamp(x, 4, W - 4), barY + barH + 6);
      }

      // Active checkpoint loupe marker
      const cx = (state.col / tot) * W;
      ctx.strokeStyle = T.blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, 2);
      ctx.lineTo(cx, barY + barH + 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, 9, 7, 0, TWO_PI);
      ctx.fillStyle = T.blue;
      ctx.fill();
    }

    function setTab(tab) {
      state.tab = tab;
      tabBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === tab)));
      compWrap.hidden = tab !== "compression";
      xrayPane.hidden = tab !== "xray";
      setLegend();
      if (tab === "compression") drawCompression();
      else if (state.file) { drawRibbon(); showPlace(); }
      else selectCheckpoint(state.cpIdx);
      updateFooter();
    }

    tabBtns.forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
    cpBtns.forEach((b) => b.addEventListener("click", () => selectCheckpoint(+b.dataset.cp)));

    // Hover on compression canvas
    compCanvas.addEventListener("pointermove", (ev) => {
      const r = compCanvas.getBoundingClientRect();
      const x = ev.clientX - r.left, y = ev.clientY - r.top;
      const W = r.width, stacked = W < 650, splitX = stacked ? W : Math.round(W * 0.49);
      let newEd = -1, newTac = -1;
      if ((!stacked && x < splitX) || (stacked && y < 260)) {
        const ly0 = 48, ly1 = stacked ? 226 : r.height - 40;
        const idx = Math.floor(((y - ly0) / (ly1 - ly0)) * D.editions.length);
        if (idx >= 0 && idx < D.editions.length) newEd = idx;
      } else {
        const tTop = (stacked ? 274 : 18) + 28, tBot = r.height - 56;
        const nT = D.tactics.length - 1;
        const idx = Math.floor(((y - tTop) / (tBot - tTop)) * nT);
        if (idx >= 0 && idx < nT) newTac = idx;
      }
      if (newEd !== state.hovEd || newTac !== state.hovTac) {
        state.hovEd = newEd;
        state.hovTac = newTac;
        drawCompression();
      }
    });
    compCanvas.addEventListener("pointerleave", () => {
      if (state.hovEd !== -1 || state.hovTac !== -1) {
        state.hovEd = state.hovTac = -1;
        drawCompression();
      }
    });

    // Drag along the line: the marker takes the file under the pointer
    function goTo(col) {
      if (onLine && col >= onLine[0].col0 && col <= onLine[onLine.length - 1].col1) {
        let lo = 0, hi = onLine.length - 1;
        while (lo < hi) { const m = (lo + hi + 1) >> 1; if (onLine[m].col0 <= col) lo = m; else hi = m - 1; }
        selectFile(onLine[lo]);
        return;
      }
      let best = 0, bestD = Infinity;
      cps.forEach((c, i) => {
        const dist = col >= c.col0 && col <= c.col1 ? 0 : Math.abs(col - 0.5 * (c.col0 + c.col1));
        if (dist < bestD) { bestD = dist; best = i; }
      });
      if (best !== state.cpIdx) selectCheckpoint(best);
    }
    function scrubRibbon(ev) {
      const r = ribbonCanvas.getBoundingClientRect();
      goTo(clamp((ev.clientX - r.left) / r.width, 0, 1) * D.oneLine.lineChars);
    }
    ribbonCanvas.addEventListener("keydown", (ev) => {
      const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -50, PageUp: 50 }[ev.key];
      if (!step || !onLine) return;
      ev.preventDefault();
      let i = onLine.findIndex((f) => f.col1 >= state.col);
      if (i < 0) i = onLine.length - 1;
      selectFile(onLine[clamp(i + step, 0, onLine.length - 1)]);
    });
    let draggingRibbon = false;
    ribbonCanvas.addEventListener("pointerdown", (ev) => { draggingRibbon = true; scrubRibbon(ev); });
    window.addEventListener("pointermove", (ev) => { if (draggingRibbon) scrubRibbon(ev); });
    window.addEventListener("pointerup", () => { draggingRibbon = false; });
    window.addEventListener("pointercancel", () => { draggingRibbon = false; });

    const redraw = () => {
      if (state.tab === "compression") drawCompression();
      else drawRibbon();
    };
    REDRAWS.push(redraw);
    new ResizeObserver(redraw).observe(shell);

    register(fig.id, (cmd) => {
      if (cmd.tab) setTab(cmd.tab);
      if (cmd.cp) {
        const idx = cps.findIndex((c) => c.id === cmd.cp);
        if (idx >= 0) selectCheckpoint(idx);
      }
    });

    setTab("xray");
  }

  /* ==========================================================================
     FIGURE 2 (#rm-primes): Non-Split Prime Detector & Landau's One-Sided Trap
     ========================================================================== */
  function mountFig2(fig, D) {
    const shell = document.createElement("div");
    shell.className = "rm-shell";
    shell.innerHTML =
      `<div class="rm-bar">` +
        `<div class="rm-bar-group">` +
          `<div class="rm-pills" data-d-pills>` +
            `<button type="button" data-d="7" aria-pressed="true">d = 7</button>` +
            `<button type="button" data-d="23" aria-pressed="false">d = 23</button>` +
            `<button type="button" data-d="31" aria-pressed="false">d = 31</button>` +
            `<button type="button" data-d="47" aria-pressed="false">d = 47</button>` +
          `</div>` +
          `<div class="rm-pills" data-m-pills>` +
            `<button type="button" data-m="1" aria-pressed="false">M = 1</button>` +
            `<button type="button" data-m="4" aria-pressed="true">M = 4</button>` +
            `<button type="button" data-m="8" aria-pressed="false">M = 8</button>` +
          `</div>` +
        `</div>` +
        `<div class="rm-bar-group">` +
          `<button type="button" class="rm-btn" data-preset-rh aria-pressed="true">All zeros on the line</button>` +
          `<button type="button" class="rm-btn bad" data-preset-off aria-pressed="false">One zero off the line</button>` +
          `<button type="button" class="rm-btn amber" data-twist-cancel aria-pressed="false">Bad choice of d</button>` +
        `</div>` +
      `</div>` +
      `<div class="rm-legend">` +
        `<span><i class="rm-dot" style="background:var(--rm-blue)"></i>Real sieved √x · R<sub>M</sub>(x) (up to 500,000)</span>` +
        `<span><i class="rm-dot dash" style="color:var(--rm-amber)"></i>One-sided ceiling 0.65·x<sup>8ε</sup></span>` +
        `<span><i class="rm-dot" style="background:var(--rm-bad)"></i>Off-line zero wave (β &gt; ½)</span>` +
        `<span><i class="rm-dot sq" style="background:var(--rm-good)"></i>Zero-free region Re s &gt; ½ + 8ε</span>` +
      `</div>` +
      `<div class="rm-canvas-wrap" data-wrap><canvas class="rm-canvas cross" data-canvas aria-label="Sieved non-split prime error R_M(x) and complex critical strip"></canvas></div>` +
      `<div class="rm-controls">` +
        `<div class="rm-slider">` +
          `<label for="rm-beta-sl">Hypothetical zero Re ρ (β)</label>` +
          `<input id="rm-beta-sl" type="range" min="0.50" max="0.80" step="0.01" value="0.50" data-beta>` +
          `<output data-beta-out>0.50</output>` +
        `</div>` +
        `<div class="rm-slider">` +
          `<label for="rm-eps-sl">Ceiling exponent 8ε</label>` +
          `<input id="rm-eps-sl" type="range" min="0.01" max="0.08" step="0.005" value="0.035" data-eps>` +
          `<output data-eps-out>8ε = 0.035</output>` +
        `</div>` +
      `</div>` +
      `<div class="rm-metrics" data-metrics></div>` +
      `<div class="rm-takeaway" data-takeaway></div>`;

    fig.insertBefore(shell, $("figcaption", fig));

    const wrap = $("[data-wrap]", shell);
    const canvas = $("[data-canvas]", shell);
    const dBtns = all("[data-d-pills] button", shell);
    const mBtns = all("[data-m-pills] button", shell);
    const btnRh = $("[data-preset-rh]", shell);
    const btnOff = $("[data-preset-off]", shell);
    const btnCancel = $("[data-twist-cancel]", shell);
    const betaSl = $("[data-beta]", shell);
    const betaOut = $("[data-beta-out]", shell);
    const epsSl = $("[data-eps]", shell);
    const epsOut = $("[data-eps-out]", shell);
    const metricsEl = $("[data-metrics]", shell);
    const takeawayEl = $("[data-takeaway]", shell);

    const state = {
      d: 7,
      M: 4,
      beta: 0.50,
      gamma: D.primes.zeros[0], // 14.134725
      eightEps: 0.035,
      twistCancels: false,
      hovIdx: -1,
    };

    const us = D.primes.us;
    const uMin = us[0], uMax = us[us.length - 1];

    function syncControls() {
      dBtns.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.d === state.d)));
      mBtns.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.m === state.M)));
      btnRh.setAttribute("aria-pressed", String(state.beta <= 0.501));
      btnOff.setAttribute("aria-pressed", String(state.beta > 0.501));
      btnCancel.setAttribute("aria-pressed", String(state.twistCancels));
      betaSl.value = state.beta.toFixed(2);
      betaOut.textContent = state.beta.toFixed(2);
      epsSl.value = state.eightEps.toFixed(3);
      epsOut.textContent = `8ε = ${state.eightEps.toFixed(3)}`;
    }

    function draw() {
      const T = readTokens();
      const W = Math.max(300, wrap.clientWidth || 860);
      const stacked = W < 640;
      const H = stacked ? 540 : 355;
      wrap.style.height = H + "px";
      const ctx = setupCanvas(canvas, W, H);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      const key = `d${state.d}_M${state.M}`;
      const rawR = D.primes.curves[key];
      const info = D.primes.constants[key];
      const hasOff = state.beta > 0.501;

      // Compute curves: base = sqrt(x) * R_M(x); with off-line zero wave scaled for visibility
      // Exact residue at rho in R_M(x) is -2 Re( x^{rho - 1} / (rho*(1-rho)) ) / phi(M) -> times sqrt(x) is x^{beta-1/2}
      // Since |rho*(1-rho)| ~ 200 at gamma=14.13, the true wave stays far below the ceiling on this range.
      // It is drawn about 45x larger so the breach is visible; the figure caption says so.
      const phiM = info.phiM;
      const denom = Math.hypot(state.beta, state.gamma) * Math.hypot(1 - state.beta, state.gamma);
      const ampScale = 3.2 / phiM;
      const baseVals = new Float64Array(us.length);
      const waveVals = new Float64Array(us.length);
      const totalVals = new Float64Array(us.length);
      const ceilVals = new Float64Array(us.length);

      let maxBreach = 0;
      let firstBreachX = 0; // first x where the injected wave, not the sieved curve, causes the crossing
      let baseMin = Infinity, baseMax = -Infinity, lastBaseBreachX = 0;
      for (let i = 0; i < us.length; i++) {
        const u = us[i];
        const sqx = Math.exp(0.5 * u);
        const bv = rawR[i] * sqx;
        baseVals[i] = bv;
        // One-sided ceiling: c0 * x^(8*eps) matching scale of sqrt(x)*R_M(x)
        const cv = 0.65 * Math.exp(state.eightEps * u);
        ceilVals[i] = cv;
        let wv = 0;
        if (hasOff) {
          const grow = Math.exp((state.beta - 0.5) * u);
          wv = (ampScale * 2.0 * grow * Math.cos(state.gamma * u)) / Math.sqrt(denom);
        }
        waveVals[i] = wv;
        baseMin = Math.min(baseMin, bv);
        baseMax = Math.max(baseMax, bv);
        if (bv > cv) lastBaseBreachX = Math.exp(u);
        const tv = state.twistCancels ? bv : bv + wv;
        totalVals[i] = tv;
        if (tv > cv) {
          if (firstBreachX === 0 && bv <= cv) firstBreachX = Math.exp(u);
          if (tv - cv > maxBreach) maxBreach = tv - cv;
        }
      }

      // Dynamic y range
      let yAbs = 1.6;
      for (let i = 0; i < us.length; i++) {
        yAbs = Math.max(yAbs, Math.abs(totalVals[i]) * 1.12, ceilVals[i] * 1.25);
      }
      yAbs = Math.min(yAbs, 14);

      // ---- LEFT PANE: Prime wave
      const splitX = stacked ? W : Math.round(W * 0.64);
      const px0 = 54, px1 = (stacked ? W : splitX) - 18;
      const py0 = 32, py1 = (stacked ? 275 : H) - 34;

      const xOfU = (u) => lerp(px0, px1, (u - uMin) / (uMax - uMin));
      const yOfV = (v) => lerp(py1, py0, (clamp(v, -yAbs, yAbs) + yAbs) / (2 * yAbs));

      ctx.fillStyle = T.fg;
      ctx.font = `600 12px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(
        W < 500
          ? `√x · R_${state.M}(x)  (d = ${state.d}, ℓ_d = ${info.chowlaSelbergConst.toFixed(2)})`
          : `Non-split prime error √x · R_${state.M}(x)  (d = ${state.d}, ℓ_d = ${info.chowlaSelbergConst.toFixed(4)})`,
        px0,
        10
      );

      // Horizontal grid + zero axis
      ctx.font = `500 10px ${T.mono}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const yStep = yAbs > 6 ? 3 : yAbs > 3 ? 1.5 : 0.5;
      for (let v = -Math.floor(yAbs / yStep) * yStep; v <= yAbs; v += yStep) {
        const y = yOfV(v);
        if (y < py0 - 2 || y > py1 + 2) continue;
        ctx.strokeStyle = Math.abs(v) < 1e-6 ? rgba(T.fg3, 0.45) : rgba(T.fg4, 0.13);
        ctx.lineWidth = Math.abs(v) < 1e-6 ? 1.2 : 1;
        ctx.beginPath();
        ctx.moveTo(px0, y);
        ctx.lineTo(px1, y);
        ctx.stroke();
        ctx.fillStyle = T.fg4;
        ctx.fillText(v === 0 ? "0" : (v > 0 ? "+" : "") + v.toFixed(1), px0 - 7, y);
      }

      // X axis log ticks
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const xv of [100, 1000, 10000, 100000, 500000]) {
        const x = xOfU(Math.log(xv));
        if (x < px0 || x > px1) continue;
        ctx.strokeStyle = rgba(T.fg4, 0.12);
        ctx.beginPath();
        ctx.moveTo(x, py0);
        ctx.lineTo(x, py1);
        ctx.stroke();
        ctx.fillStyle = T.fg4;
        ctx.fillText(xv >= 1000 ? `${xv / 1000}k` : String(xv), x, py1 + 7);
      }
      ctx.fillStyle = T.fg3;
      ctx.font = `500 10px ${T.sans}`;
      ctx.fillText("x (log scale)", 0.5 * (px0 + px1), py1 + 20);

      // Shaded forbidden zone above one-sided ceiling
      ctx.save();
      ctx.beginPath();
      ctx.rect(px0, py0, px1 - px0, py1 - py0);
      ctx.clip();

      ctx.beginPath();
      ctx.moveTo(px0, py0);
      for (let i = 0; i < us.length; i++) ctx.lineTo(xOfU(us[i]), yOfV(ceilVals[i]));
      ctx.lineTo(px1, py0);
      ctx.closePath();
      ctx.fillStyle = rgba(T.amber, T.dark ? 0.12 : 0.08);
      ctx.fill();

      // One-sided ceiling dashed curve
      ctx.strokeStyle = T.amber;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let i = 0; i < us.length; i++) {
        const x = xOfU(us[i]), y = yOfV(ceilVals[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // If twist cancels while beta > 0.5, draw ghost cancelled wave!
      if (hasOff && state.twistCancels) {
        ctx.strokeStyle = rgba(T.bad, 0.30);
        ctx.lineWidth = 1.3;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        for (let i = 0; i < us.length; i++) {
          const x = xOfU(us[i]), y = yOfV(baseVals[i] + waveVals[i]);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Highlight breach segments in crimson
      if (maxBreach > 0) {
        ctx.fillStyle = rgba(T.bad, 0.18);
        ctx.beginPath();
        let inB = false;
        for (let i = 0; i < us.length; i++) {
          const x = xOfU(us[i]), yT = yOfV(totalVals[i]), yC = yOfV(ceilVals[i]);
          if (totalVals[i] > ceilVals[i]) {
            if (!inB) { ctx.moveTo(x, yC); inB = true; }
            ctx.lineTo(x, yT);
          } else if (inB) {
            ctx.lineTo(x, yC);
            inB = false;
          }
        }
        if (inB) ctx.lineTo(px1, yOfV(ceilVals[us.length - 1]));
        ctx.fill();
      }

      // Main prime wave curve
      ctx.strokeStyle = maxBreach > 0 ? T.bad : T.blue;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      for (let i = 0; i < us.length; i++) {
        const x = xOfU(us[i]), y = yOfV(totalVals[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Ceiling label cleanly on left side where wave is small
      haloText(ctx, stacked ? "ceiling 0.65·x^(8ε)" : "one-sided ceiling 0.65·x^(8ε)", px0 + 8, yOfV(ceilVals[8]) - 11, T.amber, T.bg, "left", `600 10.5px ${T.mono}`);

      // Hover crosshair
      if (state.hovIdx >= 0 && state.hovIdx < us.length) {
        const hi = state.hovIdx;
        const hx = xOfU(us[hi]), hy = yOfV(totalVals[hi]);
        ctx.strokeStyle = rgba(T.fg3, 0.4);
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(hx, py0);
        ctx.lineTo(hx, py1);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(hx, hy, 4.2, 0, TWO_PI);
        ctx.fillStyle = maxBreach > 0 && totalVals[hi] > ceilVals[hi] ? T.bad : T.blue;
        ctx.fill();
        ctx.strokeStyle = T.bg;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();

      // Divider
      if (!stacked) {
        ctx.strokeStyle = T.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(splitX + 0.5, 14);
        ctx.lineTo(splitX + 0.5, H - 14);
        ctx.stroke();
      } else {
        ctx.strokeStyle = T.line;
        ctx.beginPath();
        ctx.moveTo(16, 286.5);
        ctx.lineTo(W - 16, 286.5);
        ctx.stroke();
      }

      // ---- RIGHT PANE: Complex Critical Strip 0 <= Re s <= 1
      const sx0 = (stacked ? 44 : splitX + 40);
      const sx1 = W - 26;
      const sy0 = stacked ? 314 : 32;
      const sy1 = H - 34;

      ctx.fillStyle = T.fg;
      ctx.font = `600 12px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("Critical strip (0 < Re s < 1)", sx0 - 14, stacked ? 294 : 10);

      const xRe = (re) => lerp(sx0, sx1, re);
      const yIm = (im) => lerp(sy1, sy0, im / 42.0);

      // Strip background
      ctx.fillStyle = rgba(T.fg4, 0.06);
      ctx.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);

      // Zero-free half-plane Re s > 1/2 + 8*eps
      const zfRe = clamp(0.5 + state.eightEps, 0.5, 0.98);
      ctx.fillStyle = rgba(T.good, T.dark ? 0.16 : 0.11);
      ctx.fillRect(xRe(zfRe), sy0, xRe(1.0) - xRe(zfRe), sy1 - sy0);

      // Strip borders & critical line Re s = 1/2
      ctx.strokeStyle = T.line2;
      ctx.lineWidth = 1;
      ctx.strokeRect(sx0, sy0, sx1 - sx0, sy1 - sy0);

      ctx.strokeStyle = T.blue;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(xRe(0.5), sy0);
      ctx.lineTo(xRe(0.5), sy1);
      ctx.stroke();

      // Barrier Re s = 1/2 + 8*eps
      ctx.strokeStyle = T.good;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(xRe(zfRe), sy0);
      ctx.lineTo(xRe(zfRe), sy1);
      ctx.stroke();
      ctx.setLineDash([]);

      // Real first 7 zeta zeros on Re s = 1/2
      for (const g of D.primes.zeros) {
        if (g > 40.5) break;
        const zy = yIm(g);
        ctx.beginPath();
        ctx.arc(xRe(0.5), zy, 3.3, 0, TWO_PI);
        ctx.fillStyle = T.blue;
        ctx.fill();
        ctx.strokeStyle = T.bg;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Movable zero rho = beta + i*14.13 and functional reflection 1 - rho
      const rX = xRe(state.beta), rY = yIm(state.gamma);
      if (hasOff) {
        const refX = xRe(1 - state.beta);
        ctx.strokeStyle = rgba(T.bad, 0.45);
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(refX, rY);
        ctx.lineTo(rX, rY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Reflected twin 1 - rho
        ctx.beginPath();
        ctx.arc(refX, rY, 4.5, 0, TWO_PI);
        ctx.fillStyle = T.bg;
        ctx.fill();
        ctx.strokeStyle = T.bad;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        haloText(ctx, "1−ρ", refX, rY - 12, T.bad, T.bg, "center", `600 10px ${T.mono}`);

        // Pulsing ring around off-line rho
        ctx.beginPath();
        ctx.arc(rX, rY, 10, 0, TWO_PI);
        ctx.fillStyle = rgba(T.bad, state.twistCancels ? 0.10 : 0.22);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(rX, rY, 5.2, 0, TWO_PI);
        ctx.fillStyle = state.twistCancels ? T.amber : T.bad;
        ctx.fill();
        ctx.strokeStyle = T.bg;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        haloText(ctx, `ρ (${state.beta.toFixed(2)})`, rX, rY - 13, state.twistCancels ? T.amber : T.bad, T.bg, "center", `600 10px ${T.mono}`);
      } else {
        haloText(ctx, "Re s = ½", xRe(0.5) - 6, sy0 + 13, T.blue, T.bg, "right", `600 10px ${T.mono}`);
      }

      // Zero-free label
      haloText(ctx, `zero-free`, 0.5 * (xRe(zfRe) + sx1), sy0 + 30, T.good, T.bg, "center", `600 10px ${T.sans}`);
      haloText(ctx, `> ${(zfRe).toFixed(3)}`, 0.5 * (xRe(zfRe) + sx1), sy0 + 43, T.good, T.bg, "center", `500 9.5px ${T.mono}`);

      // Re axis ticks
      ctx.font = `500 10px ${T.mono}`;
      ctx.fillStyle = T.fg4;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const r of [0, 0.5, 1]) ctx.fillText(r === 0.5 ? "½" : String(r), xRe(r), sy1 + 7);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const im of [0, 14, 28, 40]) ctx.fillText(`${im}i`, sx0 - 6, yIm(im));

      // Update metrics & takeaway
      const leanEps = hasOff ? (state.beta - 0.5) / 51 : 0;
      const hi = state.hovIdx >= 0 ? state.hovIdx : us.length - 1;
      const xShow = Math.exp(us[hi]);
      const vShow = totalVals[hi];
      const statusText = !hasOff
        ? lastBaseBreachX ? "Crosses the drawn ceiling" : "Inside ceiling ✓"
        : state.twistCancels
        ? "Residue cancelled! (bad d)"
        : firstBreachX > 0
        ? `Illustrative breach at x ≈ ${fmtInt(firstBreachX)}`
        : "Growing toward ceiling…";
      const statusCls = !hasOff ? (lastBaseBreachX ? "amber" : "good") : state.twistCancels ? "amber" : "bad";

      metricsEl.innerHTML =
        `<div class="rm-metric-row">` +
          `<span class="rm-kv"><span class="k">Cursor x</span><span class="v">${fmtInt(xShow)}</span></span>` +
          `<span class="rm-kv"><span class="k">√x·R_${state.M}(x)</span><span class="v blue">${vShow >= 0 ? "+" : ""}${vShow.toFixed(4)}</span></span>` +
          `<span class="rm-kv"><span class="k">New.grh ε = (β−½)/51</span><span class="v">${hasOff ? leanEps.toFixed(5) : "—"}</span></span>` +
          `<span class="rm-kv"><span class="k">Landau check</span><span class="v ${statusCls}">${statusText}</span></span>` +
        `</div>`;

      takeawayEl.innerHTML = !hasOff
        ? `<strong>Under RH (β = 0.50):</strong> on the plotted grid up to 500,000, <code>√x·R_${state.M}(x)</code> for <code>d = ${state.d}</code> stays inside <code>[${baseMin.toFixed(3)}, ${baseMax >= 0 ? "+" : ""}${baseMax.toFixed(3)}]</code>` +
          (lastBaseBreachX
            ? ` and crosses this illustrative ceiling, last at x ≈ ${fmtInt(lastBaseBreachX)}. The theorem only claims the bound <code>x<sup>8ε</sup></code> for all sufficiently large x.`
            : `, below the drawn ceiling <code>0.65·x<sup>8ε</sup></code>.`)
        : state.twistCancels
        ? `<strong>A bad d hides the wave.</strong> For such a <code>d</code>, the twisted function is zero at ρ as well, and the two cancel. A lemma in the proof, <code>exists_entireL_quadTwist_ne_zero</code>, always finds a <code>d</code> without this problem.`
        : `<strong>The wave grows, and so does the ceiling.</strong> The wave grows like <code>x<sup>${(state.beta - 0.5).toFixed(2)}</sup></code> and the ceiling like <code>x<sup>${state.eightEps.toFixed(3)}</sup></code>. The proof picks <code>ε = (β − ½)/51</code>, which makes the wave the faster of the two, so in the end it has to break through. It is drawn about 45 times its true size.`;
    }

    dBtns.forEach((b) => b.addEventListener("click", () => { state.d = +b.dataset.d; syncControls(); draw(); }));
    mBtns.forEach((b) => b.addEventListener("click", () => { state.M = +b.dataset.m; syncControls(); draw(); }));
    btnRh.addEventListener("click", () => { state.beta = 0.50; state.twistCancels = false; syncControls(); draw(); });
    btnOff.addEventListener("click", () => { state.beta = 0.72; state.twistCancels = false; syncControls(); draw(); });
    btnCancel.addEventListener("click", () => {
      if (state.beta <= 0.501) state.beta = 0.72;
      state.twistCancels = !state.twistCancels;
      syncControls();
      draw();
    });
    betaSl.addEventListener("input", () => {
      state.beta = +betaSl.value;
      if (state.beta <= 0.501) state.twistCancels = false;
      syncControls();
      draw();
    });
    epsSl.addEventListener("input", () => { state.eightEps = +epsSl.value; syncControls(); draw(); });

    canvas.addEventListener("pointermove", (ev) => {
      const r = canvas.getBoundingClientRect();
      const x = ev.clientX - r.left;
      const stacked = r.width < 640;
      const px0 = 54, px1 = (stacked ? r.width : Math.round(r.width * 0.64)) - 18;
      if (x >= px0 && x <= px1) {
        const u = lerp(uMin, uMax, (x - px0) / (px1 - px0));
        const idx = clamp(Math.round(((u - uMin) / (uMax - uMin)) * (us.length - 1)), 0, us.length - 1);
        if (idx !== state.hovIdx) { state.hovIdx = idx; draw(); }
      } else if (state.hovIdx !== -1) { state.hovIdx = -1; draw(); }
    });
    canvas.addEventListener("pointerleave", () => { if (state.hovIdx !== -1) { state.hovIdx = -1; draw(); } });

    REDRAWS.push(draw);
    new ResizeObserver(draw).observe(shell);

    register(fig.id, (cmd) => {
      if (cmd.d !== undefined) state.d = cmd.d;
      if (cmd.M !== undefined) state.M = cmd.M;
      if (cmd.beta !== undefined) state.beta = cmd.beta;
      if (cmd.twistCancels !== undefined) state.twistCancels = cmd.twistCancels;
      syncControls();
      draw();
    });

    syncControls();
    draw();
  }

  /* ==========================================================================
     FIGURE 3 (#rm-squeeze): Covolume Vise (star_inequality) & Product Formula
     ========================================================================== */
  function mountFig3(fig, D) {
    const shell = document.createElement("div");
    shell.className = "rm-shell";
    shell.innerHTML =
      `<div class="rm-bar">` +
        `<div class="rm-bar-group">` +
          `<div class="rm-pills" data-tabs>` +
            `<button type="button" data-tab="vise" aria-pressed="true">The two bounds</button>` +
            `<button type="button" data-tab="product" aria-pressed="false">Product formula</button>` +
          `</div>` +
        `</div>` +
        `<div class="rm-bar-group" data-vise-acts>` +
          `<button type="button" class="rm-btn primary" data-anim>▶ Cancel 4 main terms</button>` +
          `<button type="button" class="rm-btn" data-reset>Reset</button>` +
        `</div>` +
        `<div class="rm-bar-group" data-pf-acts hidden>` +
          `<div class="rm-pills" data-pf-pills></div>` +
        `</div>` +
      `</div>` +
      `<div class="rm-legend" data-legend></div>` +
      `<div class="rm-canvas-wrap" data-wrap><canvas class="rm-canvas" data-canvas aria-label="Covolume squeeze vise and adelic product formula balance"></canvas></div>` +
      `<div class="rm-controls" data-vise-ctrl>` +
        `<div class="rm-pills" data-step-pills>` +
          `<button type="button" data-st="0" aria-pressed="false">0 Raw</button>` +
          `<button type="button" data-st="1" aria-pressed="false">1 Stirling/CS</button>` +
          `<button type="button" data-st="2" aria-pressed="false">2 Level N</button>` +
          `<button type="button" data-st="3" aria-pressed="false">3 Prime logs</button>` +
          `<button type="button" data-st="4" aria-pressed="true">4 h_main → (⋆)</button>` +
        `</div>` +
        `<div class="rm-slider">` +
          `<label for="rm-a-sl">Chain exponent a (m = x<sup>a</sup>)</label>` +
          `<input id="rm-a-sl" type="range" min="0.15" max="0.85" step="0.01" value="0.50" data-a>` +
          `<output data-a-out>a = 0.50 (√x)</output>` +
        `</div>` +
      `</div>` +
      `<div class="rm-metrics" data-metrics></div>` +
      `<div class="rm-takeaway" data-takeaway></div>`;

    fig.insertBefore(shell, $("figcaption", fig));

    const tabBtns = all("[data-tabs] button", shell);
    const viseActs = $("[data-vise-acts]", shell);
    const pfActs = $("[data-pf-acts]", shell);
    const pfPills = $("[data-pf-pills]", shell);
    const legendEl = $("[data-legend]", shell);
    const wrap = $("[data-wrap]", shell);
    const canvas = $("[data-canvas]", shell);
    const viseCtrl = $("[data-vise-ctrl]", shell);
    const stepBtns = all("[data-step-pills] button", shell);
    const animBtn = $("[data-anim]", shell);
    const resetBtn = $("[data-reset]", shell);
    const aSl = $("[data-a]", shell);
    const aOut = $("[data-a-out]", shell);
    const metricsEl = $("[data-metrics]", shell);
    const takeawayEl = $("[data-takeaway]", shell);

    const pfList = D.squeeze.productFormula;
    pfPills.innerHTML = pfList
      .map((p, i) => `<button type="button" data-pf="${i}" aria-pressed="${i === 0}">q = ${esc(p.label)}</button>`)
      .join("");
    const pfBtns = all("button", pfPills);

    const state = {
      tab: "vise",
      step: 4,
      stepVis: 4.0,
      aExp: 0.50,
      pfIdx: 0,
      animating: false,
    };

    function setLegend() {
      if (state.tab === "vise") {
        legendEl.innerHTML =
          `<span><i class="rm-dot sq" style="background:var(--rm-blue)"></i>Upper jaw: Thms A + B (h<sub>main</sub> − m·rem + L)</span>` +
          `<span><i class="rm-dot sq" style="background:var(--rm-good)"></i>Lower jaw: Thm C · Product formula (h<sub>main</sub> − 3L)</span>` +
          `<span><i class="rm-dot sq" style="background:var(--rm-amber)"></i>Cancelled main terms (identical on both jaws)</span>`;
      } else {
        legendEl.innerHTML =
          `<span><i class="rm-dot sq" style="background:var(--rm-blue)"></i>Archimedean place ∞: log |q|<sub>∞</sub></span>` +
          `<span><i class="rm-dot sq" style="background:var(--rm-good)"></i>Prime places p | num: −v<sub>p</sub>(q) log p (&lt; 0)</span>` +
          `<span><i class="rm-dot sq" style="background:var(--rm-amber)"></i>Prime places p | den: −v<sub>p</sub>(q) log p (&gt; 0)</span>`;
      }
    }

    function drawIsoBox(ctx, cx, botY, w, d, h, baseHex, dark, alpha = 1) {
      const rgb = hexRgb(baseHex);
      const dx = w * 0.5, dy = d * 0.28;
      // Top face
      const ty = botY - h;
      ctx.beginPath();
      ctx.moveTo(cx, ty - dy);
      ctx.lineTo(cx + dx, ty);
      ctx.lineTo(cx, ty + dy);
      ctx.lineTo(cx - dx, ty);
      ctx.closePath();
      ctx.fillStyle = shadeRgb(rgb, 0.92, 0.10, dark, alpha);
      ctx.fill();
      ctx.strokeStyle = rgba(baseHex, 0.55 * alpha);
      ctx.lineWidth = 1;
      ctx.stroke();

      // Left face
      ctx.beginPath();
      ctx.moveTo(cx - dx, ty);
      ctx.lineTo(cx, ty + dy);
      ctx.lineTo(cx, botY + dy);
      ctx.lineTo(cx - dx, botY);
      ctx.closePath();
      ctx.fillStyle = shadeRgb(rgb, 0.58, 0.02, dark, alpha);
      ctx.fill();
      ctx.stroke();

      // Right face
      ctx.beginPath();
      ctx.moveTo(cx + dx, ty);
      ctx.lineTo(cx, ty + dy);
      ctx.lineTo(cx, botY + dy);
      ctx.lineTo(cx + dx, botY);
      ctx.closePath();
      ctx.fillStyle = shadeRgb(rgb, 0.36, 0.0, dark, alpha);
      ctx.fill();
      ctx.stroke();
    }

    function drawVise() {
      const T = readTokens();
      const W = Math.max(300, wrap.clientWidth || 860);
      const stacked = W < 650;
      const H = stacked ? 685 : 370;
      wrap.style.height = H + "px";
      const ctx = setupCanvas(canvas, W, H);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      const splitX = stacked ? W : Math.round(W * 0.53);

      // ---- LEFT: 3D Covolume Vise
      const lW = stacked ? W : splitX;
      const lH = stacked ? 330 : H;
      ctx.fillStyle = T.fg;
      ctx.font = `600 12px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("The covolume vise: squeezing (V + 2δ) / D", 18, 12);

      const cx = stacked ? 98 : lW * 0.5;
      const labelX = lW * 0.5;
      const blockScale = stacked ? 0.6 : 1;
      const stageBot = lH - 46;
      const stageTop = 44;

      // 4 removable main blocks (step 1..4) — shrink smoothly as state.stepVis increases!
      const blocks = [
        { k: 1, hMax: 32, lbl: "Stirling + Chowla–Selberg", col: T.amber },
        { k: 2, hMax: 38, lbl: "Level prime N vs m excesses", col: T.purple },
        { k: 3, hMax: 30, lbl: "log x, log x₁ main asymptotics", col: T.teal },
        { k: 4, hMax: 66, lbl: "h_main = m · k · 𝖴", col: T.gold },
      ];

      // Base pedestal (Theorem C lower jaw)
      const lowerH = 26;
      drawIsoBox(ctx, cx, stageBot, 160, 74, lowerH, T.good, T.dark, 0.95);
      haloText(ctx, "Thm C · Lower jaw (h_main − 3L)", labelX, stageBot + 32, T.good, T.bg, "center", `600 10.5px ${T.mono}`);

      // Stack remaining uncancelled main blocks + core residual crystal
      let curY = stageBot - lowerH;
      for (const b of blocks) {
        const remain = clamp(b.k - state.stepVis, 0, 1);
        if (remain > 0.02) {
          const bh = b.hMax * blockScale * remain;
          drawIsoBox(ctx, cx, curY, 134, 62, bh, b.col, T.dark, 0.30 + 0.55 * remain);
          if (bh > 15) {
            haloText(ctx, b.lbl, cx + 78, curY - bh * 0.5, b.col, T.bg, "left", `500 10px ${T.sans}`);
          }
          curY -= bh + 2;
        }
      }

      // Residual squeezed core: m * rem <= f * a * log^5 b
      const coreH = 44;
      drawIsoBox(ctx, cx, curY, 118, 54, coreH, T.blue, T.dark, 0.22);
      // Inner lattice dots cleanly framing center
      ctx.fillStyle = rgba(T.blue, 0.65);
      for (const [gx, gy] of [[-2,-1],[-2,1],[2,-1],[2,1],[-1,-1],[1,-1],[-1,1],[1,1]]) {
        ctx.beginPath();
        ctx.arc(cx + gx * 18, curY - coreH * 0.5 + gy * 11, 2.0, 0, TWO_PI);
        ctx.fill();
      }
      rrect(ctx, cx - 44, curY - coreH * 0.5 - 10, 88, 20, 6);
      ctx.fillStyle = rgba(T.bg, 0.88);
      ctx.fill();
      ctx.fillStyle = T.fg;
      ctx.font = `700 11px ${T.mono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("(V + 2δ) / D", cx, curY - coreH * 0.5);

      // Upper jaw (Theorems A + B) pressing down onto top of core!
      const topY = curY - coreH - 4;
      const upperH = 24;
      drawIsoBox(ctx, cx, topY, 160, 74, upperH, T.blue, T.dark, 0.94);

      // Press arrows on upper jaw
      ctx.strokeStyle = T.blue;
      ctx.lineWidth = 2;
      for (const ox of [-46, 0, 46]) {
        const ay0 = Math.max(stageTop, topY - upperH - 26);
        const ay1 = topY - upperH - 8;
        if (ay1 - ay0 > 6) {
          ctx.beginPath();
          ctx.moveTo(cx + ox, ay0);
          ctx.lineTo(cx + ox, ay1);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx + ox - 4, ay1 - 5);
          ctx.lineTo(cx + ox, ay1);
          ctx.lineTo(cx + ox + 4, ay1 - 5);
          ctx.stroke();
        }
      }
      haloText(
        ctx,
        state.stepVis >= 3.85 ? "Thms A + B · Upper jaw (−m·rem + L)" : "Thms A + B · Upper jaw (h_main − m·rem + L)",
        labelX,
        Math.max(stageTop - 4, topY - upperH - 34),
        T.blue,
        T.bg,
        "center",
        `600 10.5px ${T.mono}`
      );

      // When fully cancelled (step 4), show the (⋆) badge beside the jaws
      if (state.stepVis >= 3.7) {
        const bx = stacked ? lW - 164 : 18, by = stacked ? 40 : 54;
        rrect(ctx, bx, by, 146, 52, 8);
        ctx.fillStyle = rgba(T.blue, T.dark ? 0.16 : 0.08);
        ctx.fill();
        ctx.strokeStyle = rgba(T.blue, 0.45);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = T.blue;
        ctx.font = `700 11px ${T.mono}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText("Inequality (⋆):", bx + 10, by + 9);
        ctx.fillStyle = T.fg;
        ctx.font = `600 11.5px ${T.mono}`;
        ctx.fillText("m·rem ≤ f·a·log⁵ b", bx + 10, by + 27);
      }

      // Divider
      if (!stacked) {
        ctx.strokeStyle = T.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(splitX + 0.5, 14);
        ctx.lineTo(splitX + 0.5, H - 14);
        ctx.stroke();
      } else {
        ctx.strokeStyle = T.line;
        ctx.beginPath();
        ctx.moveTo(16, 334.5);
        ctx.lineTo(W - 16, 334.5);
        ctx.stroke();
      }

      // ---- RIGHT TOP: sqrt(x) tug-of-war (m = x^a -> max(1-a, a) locks at a = 1/2!)
      const rx0 = stacked ? 24 : splitX + 24;
      const rx1 = W - 20;
      const ry0 = stacked ? 346 : 12;
      const plotTop = ry0 + 24;
      const plotBot = ry0 + 132;
      const gx0 = rx0 + 28, gx1 = rx1 - 8;

      ctx.fillStyle = T.fg;
      ctx.font = `600 12px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("Why ½? Dividing (⋆) by m = xᵃ balances 1−a vs. a", rx0, ry0);

      const xOfA = (a) => lerp(gx0, gx1, (a - 0.1) / 0.8);
      const yOfE = (e) => lerp(plotBot, plotTop, (e - 0.1) / 0.85);

      // Subtle grid
      ctx.strokeStyle = rgba(T.fg4, 0.14);
      ctx.lineWidth = 1;
      for (const ev of [0.25, 0.5, 0.75]) {
        const y = yOfE(ev);
        ctx.beginPath(); ctx.moveTo(gx0, y); ctx.lineTo(gx1, y); ctx.stroke();
        ctx.fillStyle = T.fg4;
        ctx.font = `500 9.5px ${T.mono}`;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(ev === 0.5 ? "½" : ev.toFixed(2), gx0 - 6, y);
      }

      // Truncation cost 1 - a (dashed amber) and lift cost a (dashed teal)
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = rgba(T.amber, 0.75);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(xOfA(0.15), yOfE(0.85)); ctx.lineTo(xOfA(0.85), yOfE(0.15)); ctx.stroke();
      ctx.strokeStyle = rgba(T.teal, 0.75);
      ctx.beginPath(); ctx.moveTo(xOfA(0.15), yOfE(0.15)); ctx.lineTo(xOfA(0.85), yOfE(0.85)); ctx.stroke();
      ctx.setLineDash([]);

      // Envelope max(1 - a, a)
      ctx.strokeStyle = T.blue;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(xOfA(0.15), yOfE(0.85));
      ctx.lineTo(xOfA(0.5), yOfE(0.5));
      ctx.lineTo(xOfA(0.85), yOfE(0.85));
      ctx.stroke();

      // Optimal vertex at (0.5, 0.5)
      ctx.beginPath();
      ctx.arc(xOfA(0.5), yOfE(0.5), 4.5, 0, TWO_PI);
      ctx.fillStyle = T.good;
      ctx.fill();
      haloText(ctx, "m ≈ √x → ½", xOfA(0.5), yOfE(0.5) + 14, T.good, T.bg, "center", `600 10px ${T.mono}`);

      // Live slider dot
      const curE = Math.max(1 - state.aExp, state.aExp);
      const sx = xOfA(state.aExp), sy = yOfE(curE);
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, TWO_PI);
      ctx.fillStyle = Math.abs(state.aExp - 0.5) < 0.015 ? T.good : T.bad;
      ctx.fill();
      ctx.strokeStyle = T.bg;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      haloText(ctx, `x^${curE.toFixed(2)}`, sx, sy - 13, Math.abs(state.aExp - 0.5) < 0.015 ? T.good : T.bad, T.bg, "center", `600 10px ${T.mono}`);

      // ---- RIGHT BOTTOM: 4-step Cancellation Ledger
      const ledTop = plotBot + 24;
      ctx.fillStyle = T.fg;
      ctx.font = `600 11.5px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("Exact cancellations inside New/Main.lean", rx0, ledTop);

      const cals = D.squeeze.cancellations;
      const cRowH = 38;
      cals.forEach((c, idx) => {
        const cy = ledTop + 20 + idx * cRowH;
        const done = state.step >= c.step;
        const active = state.step === c.step;
        rrect(ctx, rx0, cy, rx1 - rx0, cRowH - 5, 7);
        ctx.fillStyle = active ? rgba(T.blue, 0.10) : done ? rgba(T.good, 0.06) : rgba(T.fg4, 0.05);
        ctx.fill();
        ctx.strokeStyle = active ? rgba(T.blue, 0.45) : T.line;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = `600 10.5px ${T.mono}`;
        ctx.fillStyle = done ? T.good : T.fg4;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(done ? `✓ ${c.step}` : `· ${c.step}`, rx0 + 8, cy + 5);

        ctx.font = `600 11px ${T.sans}`;
        ctx.fillStyle = active ? T.blue : T.fg;
        ctx.fillText(c.title, rx0 + 34, cy + 4);

        ctx.font = `500 10px ${T.mono}`;
        ctx.fillStyle = T.fg3;
        ctx.fillText(`cancels: ${c.cancels}`, rx0 + 34, cy + 19);
      });

      const bestExp = Math.max(1 - state.aExp, state.aExp);
      metricsEl.innerHTML =
        `<div class="rm-metric-row">` +
          `<span class="rm-kv"><span class="k">Cancellations</span><span class="v blue">${state.step} / 4</span></span>` +
          `<span class="rm-kv"><span class="k">Chain length</span><span class="v">m = x^${state.aExp.toFixed(2)}</span></span>` +
          `<span class="rm-kv"><span class="k">Resulting zero-free line</span><span class="v ${Math.abs(state.aExp - 0.5) < 0.015 ? "good" : "amber"}">Re s &gt; ${bestExp.toFixed(2)} + 8ε</span></span>` +
        `</div>`;
      takeawayEl.innerHTML =
        `<strong>Where the ½ comes from.</strong> A longer chain, <code>m = x<sup>a</sup></code>, saves more, but its own cost grows with <code>m</code>. The two balance near <code>m = √x</code>. Once all four shared terms are gone, <code>m·rem ≤ f·a·log⁵ b</code> is left.`;
    }

    function drawProductFormula() {
      const T = readTokens();
      const W = Math.max(300, wrap.clientWidth || 860);
      const narrow = W < 650;
      const sumFont = `600 11.5px ${T.mono}`, noteFont = `500 11px ${T.sans}`;
      const measure = canvas.getContext("2d");
      measure.font = sumFont;
      const sumLines = wrapLines(measure, "EXACT SUM = 0.000000 ⇒ HeightLe c 1 implies 0 ≤ c" + (narrow ? "" : " (New.Heights.Heights.HeightLe.nonneg)"), W - 60);
      measure.font = noteFont;
      const noteLines = wrapLines(
        measure,
        "Theorem C applies this identity to (𝔷(θ)/𝔷(1))² · (𝔷(1)²/𝔷(θ)²) = 1: small Archimedean covolume V + small index δ cannot push total height below 0.",
        W - 60
      );
      const cardH = 14 + sumLines.length * 17 + noteLines.length * 16;
      const H = 288 + cardH;
      wrap.style.height = H + "px";
      const ctx = setupCanvas(canvas, W, H);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      const ex = pfList[state.pfIdx];
      ctx.fillStyle = T.fg;
      ctx.font = `600 12.5px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(
        narrow
          ? `log |q|_∞ + ∑_p log |q|_p = 0  (q = ${ex.label})`
          : `Product formula on ℚ: log |q|_∞ + ∑_p log |q|_p = 0  (q = ${ex.label})`,
        18,
        12
      );

      // Horizontal zero-balance bar chart!
      const cx = W * 0.5;
      const maxSpan = Math.max(4.5, Math.abs(ex.logArch) * 1.15, ...ex.padics.map((p) => Math.abs(p.logNorm) * 1.25));
      const halfBar = narrow ? W * 0.27 : Math.min(W * 0.5 - 170, 340); // leaves room for the value labels
      const scale = halfBar / maxSpan;

      const items = [
        { lbl: "∞ (real norm)", val: ex.logArch, col: T.blue, sub: `log(${ex.num}/${ex.den})` },
        ...ex.padics.map((p) => ({
          lbl: `p = ${p.p}`,
          val: p.logNorm,
          col: p.logNorm < 0 ? T.good : T.amber,
          sub: `${p.val > 0 ? "−" : "+"}${Math.abs(p.val)}·log ${p.p}`,
        })),
      ];

      const topY = 48;
      const botY = 257;
      const rowH = Math.min(44, (botY - topY) / items.length);

      // Zero vertical axis
      ctx.strokeStyle = T.fg3;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, topY - 8);
      ctx.lineTo(cx, topY + items.length * rowH + 6);
      ctx.stroke();

      haloText(ctx, narrow ? "← smaller" : "← smaller (divisible by p)", cx - 12, topY - 12, T.fg3, T.bg, "right", `500 10px ${T.sans}`);
      haloText(ctx, narrow ? "larger →" : "larger (denominator / archimedean) →", cx + 12, topY - 12, T.fg3, T.bg, "left", `500 10px ${T.sans}`);

      items.forEach((it, idx) => {
        const y = topY + idx * rowH + 6;
        const bh = Math.min(24, rowH - 12);
        const bw = Math.abs(it.val) * scale;
        const bx = it.val >= 0 ? cx : cx - bw;

        rrect(ctx, bx, y, Math.max(3, bw), bh, 5);
        ctx.fillStyle = rgba(it.col, 0.85);
        ctx.fill();

        // Label on opposite side of bar
        ctx.font = `600 11px ${T.mono}`;
        ctx.textBaseline = "middle";
        const midY = y + bh * 0.5;
        if (it.val >= 0) {
          ctx.textAlign = "right";
          ctx.fillStyle = T.fg;
          ctx.fillText(it.lbl, cx - 10, midY);
          ctx.textAlign = "left";
          ctx.fillStyle = it.col;
          ctx.fillText(narrow ? `+${it.val.toFixed(4)}` : `+${it.val.toFixed(4)}  (${it.sub})`, cx + bw + 8, midY);
        } else {
          ctx.textAlign = "left";
          ctx.fillStyle = T.fg;
          ctx.fillText(it.lbl, cx + 10, midY);
          ctx.textAlign = "right";
          ctx.fillStyle = it.col;
          ctx.fillText(narrow ? it.val.toFixed(4) : `(${it.sub})  ${it.val.toFixed(4)}`, cx - bw - 8, midY);
        }
      });

      // Bottom balance summary card connecting directly to Theorem C
      const cardY = 273;
      rrect(ctx, 18, cardY, W - 36, cardH, 9);
      ctx.fillStyle = rgba(T.good, T.dark ? 0.14 : 0.08);
      ctx.fill();
      ctx.strokeStyle = rgba(T.good, 0.4);
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = sumFont;
      ctx.fillStyle = T.good;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      let lineY = cardY + 8;
      for (const line of sumLines) { ctx.fillText(line, 30, lineY); lineY += 17; }
      ctx.font = noteFont;
      ctx.fillStyle = T.fg2;
      for (const line of noteLines) { ctx.fillText(line, 30, lineY); lineY += 16; }

      metricsEl.innerHTML =
        `<div class="rm-metric-row">` +
          `<span class="rm-kv"><span class="k">Archimedean log|q|</span><span class="v blue">${ex.logArch >= 0 ? "+" : ""}${ex.logArch.toFixed(6)}</span></span>` +
          `<span class="rm-kv"><span class="k">∑ log|q|_p</span><span class="v good">${(-ex.logArch >= 0 ? "+" : "") + (-ex.logArch).toFixed(6)}</span></span>` +
          `<span class="rm-kv"><span class="k">Total sum</span><span class="v good">0.000000</span></span>` +
        `</div>`;
      takeawayEl.innerHTML =
        `<strong>The bars always add up to zero.</strong> If a fraction is small in the usual sense, its denominator has to contain primes that make up for it. So a number without a denominator can’t be small, unless it is zero. That is what holds up the lower bound.`;
    }

    function draw() {
      if (state.tab === "vise") drawVise();
      else drawProductFormula();
    }

    function setTab(t) {
      if (t !== "vise" && state.animating) setStep(4);
      state.tab = t;
      tabBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === t)));
      viseActs.hidden = t !== "vise";
      viseCtrl.hidden = t !== "vise";
      pfActs.hidden = t !== "product";
      setLegend();
      draw();
    }

    function setStep(s) {
      state.animating = false;
      state.step = clamp(s, 0, 4);
      state.stepVis = state.step;
      stepBtns.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.st === state.step)));
      draw();
    }

    function runCancelAnim() {
      if (reducedMotion()) { setStep(4); return; }
      state.animating = true;
      state.stepVis = 0;
      state.step = 0;
      const t0 = performance.now();
      const dur = 3200;
      function tick(now) {
        if (!state.animating) return;
        const p = clamp((now - t0) / dur, 0, 1);
        state.stepVis = p * 4.0;
        const sNow = Math.min(4, Math.floor(state.stepVis + 0.15));
        if (sNow !== state.step) {
          state.step = sNow;
          stepBtns.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.st === state.step)));
        }
        drawVise();
        if (p < 1) requestAnimationFrame(tick);
        else { state.animating = false; setStep(4); }
      }
      requestAnimationFrame(tick);
    }

    tabBtns.forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
    stepBtns.forEach((b) => b.addEventListener("click", () => setStep(+b.dataset.st)));
    animBtn.addEventListener("click", runCancelAnim);
    resetBtn.addEventListener("click", () => { state.aExp = 0.5; aSl.value = "0.50"; aOut.textContent = "a = 0.50 (√x)"; setStep(0); });
    aSl.addEventListener("input", () => {
      state.aExp = +aSl.value;
      aOut.textContent = Math.abs(state.aExp - 0.5) < 0.015 ? "a = 0.50 (√x)" : `a = ${state.aExp.toFixed(2)}`;
      drawVise();
    });
    pfBtns.forEach((b) => b.addEventListener("click", () => {
      state.pfIdx = +b.dataset.pf;
      pfBtns.forEach((x, i) => x.setAttribute("aria-pressed", String(i === state.pfIdx)));
      drawProductFormula();
    }));

    REDRAWS.push(draw);
    new ResizeObserver(draw).observe(shell);

    register(fig.id, (cmd) => {
      if (cmd.tab) setTab(cmd.tab);
      if (cmd.animate) runCancelAnim();
      if (cmd.step !== undefined) setStep(cmd.step);
      if (cmd.a !== undefined) {
        state.aExp = cmd.a;
        aSl.value = state.aExp.toFixed(2);
        aOut.textContent = Math.abs(state.aExp - 0.5) < 0.015 ? "a = 0.50 (√x)" : `a = ${state.aExp.toFixed(2)}`;
        draw();
      }
      if (cmd.pf !== undefined) {
        state.pfIdx = cmd.pf;
        pfBtns.forEach((x, i) => x.setAttribute("aria-pressed", String(i === state.pfIdx)));
        draw();
      }
    });

    setTab("vise");
  }

  /* ==========================================================================
     FIGURE 4 (#rm-geometry): 3D Behrend Digit Sphere & Wolsey Greedy Covering
     ========================================================================== */
  function mountFig4(fig, D) {
    const shell = document.createElement("div");
    shell.className = "rm-shell";
    shell.innerHTML =
      `<div class="rm-bar">` +
        `<div class="rm-bar-group">` +
          `<div class="rm-pills" data-tabs>` +
            `<button type="button" data-tab="behrend" aria-pressed="true">Behrend’s sphere</button>` +
            `<button type="button" data-tab="covering" aria-pressed="false">Greedy covering</button>` +
          `</div>` +
        `</div>` +
        `<div class="rm-bar-group" data-beh-acts>` +
          `<div class="rm-pills" data-lat-pills>` +
            `<button type="button" data-lat="3" aria-pressed="true">{0,1,2}³ · r²=5 (6 pts)</button>` +
            `<button type="button" data-lat="5" aria-pressed="false">{0..4}³ · r²=17 (9 pts)</button>` +
          `</div>` +
          `<button type="button" class="rm-btn bad" data-mid aria-pressed="false">+ Midpoint (1,1,1)</button>` +
        `</div>` +
        `<div class="rm-bar-group" data-cov-acts hidden>` +
          `<div class="rm-pills" data-eta-pills>` +
            `<button type="button" data-eta="0.02" aria-pressed="false">η = 0.02</button>` +
            `<button type="button" data-eta="0.04" aria-pressed="true">η = 0.04</button>` +
            `<button type="button" data-eta="0.08" aria-pressed="false">η = 0.08</button>` +
            `<button type="button" data-eta="0.12" aria-pressed="false">η = 0.12</button>` +
          `</div>` +
          `<button type="button" class="rm-btn primary" data-cov-play>▶ Run</button>` +
          `<button type="button" class="rm-btn" data-cov-step>+1 Step</button>` +
        `</div>` +
      `</div>` +
      `<div class="rm-legend" data-legend></div>` +
      `<div class="rm-canvas-wrap" data-wrap><canvas class="rm-canvas grab" data-canvas aria-label="Interactive 3D Behrend sphere and Wolsey greedy translate covering"></canvas></div>` +
      `<div class="rm-controls" data-beh-ctrl>` +
        `<div class="rm-slider">` +
          `<label for="rm-base-sl">Digit encoding base B (prevents carries when B ≥ 6 / 24)</label>` +
          `<input id="rm-base-sl" type="range" min="0" max="6" step="1" value="6" data-base>` +
          `<output data-base-out>base 24</output>` +
        `</div>` +
      `</div>` +
      `<div class="rm-metrics" data-metrics></div>` +
      `<div class="rm-takeaway" data-takeaway></div>`;

    fig.insertBefore(shell, $("figcaption", fig));

    const tabBtns = all("[data-tabs] button", shell);
    const behActs = $("[data-beh-acts]", shell);
    const covActs = $("[data-cov-acts]", shell);
    const latBtns = all("[data-lat-pills] button", shell);
    const midBtn = $("[data-mid]", shell);
    const etaBtns = all("[data-eta-pills] button", shell);
    const covPlayBtn = $("[data-cov-play]", shell);
    const covStepBtn = $("[data-cov-step]", shell);
    const legendEl = $("[data-legend]", shell);
    const wrap = $("[data-wrap]", shell);
    const canvas = $("[data-canvas]", shell);
    const behCtrl = $("[data-beh-ctrl]", shell);
    const baseSl = $("[data-base]", shell);
    const baseOut = $("[data-base-out]", shell);
    const metricsEl = $("[data-metrics]", shell);
    const takeawayEl = $("[data-takeaway]", shell);

    const BASES = [3, 4, 5, 6, 8, 12, 24];
    const state = {
      tab: "behrend",
      lat: 3, // 3 or 5
      addMid: false,
      baseIdx: 6, // base 24
      yaw: 0.62,
      pitch: 0.42,
      eta: "0.04",
      covStep: 14,
      playing: false,
    };

    function setLegend() {
      if (state.tab === "behrend") {
        legendEl.innerHTML =
          `<span><i class="rm-dot" style="background:var(--rm-blue)"></i>Sphere lattice points (thick places)</span>` +
          `<span><i class="rm-dot" style="background:var(--fg4)"></i>Unused cube lattice points</span>` +
          `<span><i class="rm-dot" style="background:var(--rm-bad)"></i>Forbidden 3-term collinear / carry collision</span>` +
          `<span>Drag 3D cube to orbit</span>`;
      } else {
        legendEl.innerHTML =
          `<span><i class="rm-dot" style="background:var(--rm-blue)"></i>Empirical F₂ translates (12-dim per step)</span>` +
          `<span><i class="rm-dot" style="background:var(--rm-amber)"></i>Worst-case IsSpread guarantee</span>` +
          `<span><i class="rm-dot dash" style="color:var(--rm-good)"></i>Target (1 − 4η)·D</span>` +
          `<span><i class="rm-dot" style="background:var(--rm-purple)"></i>Lyapunov potential ψ(F_t)</span>`;
      }
    }

    function rot3(x, y, z, yaw, pitch) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;
      return [x1, y2, z2];
    }

    function drawBehrend() {
      const T = readTokens();
      const W = Math.max(300, wrap.clientWidth || 860);
      const stacked = W < 650;
      const H = stacked ? 604 : 375;
      wrap.style.height = H + "px";
      const ctx = setupCanvas(canvas, W, H);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      const splitX = stacked ? W : Math.round(W * 0.56);
      const lW = stacked ? W : splitX;
      const lH = stacked ? 310 : H;

      const is3 = state.lat === 3;
      const M = is3 ? 3 : 5;
      const spInfo = is3 ? D.behrend.sphere3 : D.behrend.sphere5;
      const spSet = new Set(spInfo.points.map((p) => p.join(",")));
      const center = (M - 1) * 0.5;
      const sphereR = Math.sqrt(spInfo.r2);
      const base = is3 ? BASES[state.baseIdx] : 40;
      const sweepEntry = is3 ? spInfo.baseSweep[state.baseIdx] : null;
      const hits = is3 ? (state.addMid && base === 24 ? spInfo.midpointSignedHits : sweepEntry.signedHits) : 0;
      const checks = is3 ? (state.addMid && base === 24 ? 2520 : sweepEntry.signedChecks) : spInfo.signedChecks;

      // ---- LEFT: Phong-lit 3D Behrend Sphere inside integer cube
      ctx.fillStyle = T.fg;
      ctx.font = `600 12px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(
        is3
          ? `3D Behrend sphere: {0,1,2}³ ∩ {a²+b²+c² = 5}${stacked ? "" : "  (drag to orbit)"}`
          : `3D Behrend sphere: {0..4}³ ∩ {a²+b²+c² = 17}${stacked ? "" : "  (9 pts, drag to orbit)"}`,
        16,
        12
      );

      const cx = lW * 0.5, cy = lH * 0.53;
      const scale3 = Math.min(lW, lH) * (is3 ? 0.25 : 0.145);
      const camD = 9.5;
      const proj = (px, py, pz) => {
        const [rx, ry, rz] = rot3(px - center, -(py - center), pz - center, state.yaw, state.pitch);
        const f = camD / (camD - rz);
        return { x: cx + rx * scale3 * f, y: cy + ry * scale3 * f, z: rz, f };
      };

      // Subtle translucent sphere centered at origin (0, 0, 0) clipped cleanly
      const oP = proj(0, 0, 0);
      const rPx = sphereR * scale3 * oP.f * 0.96;
      ctx.save();
      ctx.beginPath();
      ctx.rect(8, 30, lW - 16, lH - 40);
      ctx.clip();

      // Draw translucent sphere shell (origin-centered sphere of radius sqrt(r^2))
      const sphGrad = ctx.createRadialGradient(oP.x - rPx * 0.25, oP.y - rPx * 0.25, rPx * 0.08, oP.x, oP.y, rPx);
      sphGrad.addColorStop(0, rgba(T.azure, T.dark ? 0.16 : 0.11));
      sphGrad.addColorStop(0.7, rgba(T.blue, T.dark ? 0.09 : 0.06));
      sphGrad.addColorStop(1, rgba(T.blue, T.dark ? 0.22 : 0.14));
      ctx.beginPath();
      ctx.arc(oP.x, oP.y, rPx, 0, TWO_PI);
      ctx.fillStyle = sphGrad;
      ctx.fill();
      ctx.strokeStyle = rgba(T.blue, T.dark ? 0.42 : 0.30);
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      const fade = ctx.createLinearGradient(0, lH - 80, 0, lH - 10);
      fade.addColorStop(0, rgba(T.bg, 0));
      fade.addColorStop(1, T.bg);
      ctx.fillStyle = fade;
      ctx.fillRect(8, lH - 80, lW - 16, 72);

      // Draw cube wireframe edges [0, M-1]^3
      const lo = 0, hi = M - 1;
      const corners = [
        [lo, lo, lo], [hi, lo, lo], [hi, hi, lo], [lo, hi, lo],
        [lo, lo, hi], [hi, lo, hi], [hi, hi, hi], [lo, hi, hi],
      ].map((c) => proj(c[0], c[1], c[2]));
      const cubeEdges = [
        [0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7],
      ];
      ctx.strokeStyle = rgba(T.fg4, 0.28);
      ctx.lineWidth = 1;
      for (const [u, v] of cubeEdges) {
        ctx.beginPath();
        ctx.moveTo(corners[u].x, corners[u].y);
        ctx.lineTo(corners[v].x, corners[v].y);
        ctx.stroke();
      }

      // Draw a clean secant chord between two sphere points to show a line hits a sphere at most twice!
      if (!state.addMid && is3) {
        const pA = proj(0, 1, 2), pB = proj(2, 1, 0);
        const dx = pB.x - pA.x, dy = pB.y - pA.y;
        ctx.strokeStyle = rgba(T.good, 0.72);
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(pA.x - dx * 0.22, pA.y - dy * 0.22);
        ctx.lineTo(pB.x + dx * 0.22, pB.y + dy * 0.22);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // If midpoint (1,1,1) added on {0,1,2}^3, draw the 3 crimson collinear triples piercing the sphere!
      if (is3 && state.addMid) {
        for (const tri of spInfo.midpointTriples) {
          const p0 = proj(...tri[0]), p2 = proj(...tri[2]);
          ctx.strokeStyle = rgba(T.bad, 0.85);
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }

      // Depth-sort all lattice points
      const pts = [];
      for (let a = 0; a < M; a++) {
        for (let b = 0; b < M; b++) {
          for (let c = 0; c < M; c++) {
            const k = `${a},${b},${c}`;
            const onSph = spSet.has(k);
            const isMid = is3 && state.addMid && a === 1 && b === 1 && c === 1;
            if (!is3 && !onSph && (a % 2 !== 0 || b % 2 !== 0 || c % 2 !== 0)) continue;
            const p = proj(a, b, c);
            pts.push({ a, b, c, onSph, isMid, ...p });
          }
        }
      }
      pts.sort((u, v) => u.z - v.z);

      for (const pt of pts) {
        if (pt.onSph || pt.isMid) {
          const rDot = (pt.isMid ? 8.2 : is3 ? 7.6 : 6.2) * pt.f;
          const colHex = pt.isMid ? T.bad : hits > 0 ? T.amber : T.blue;
          const rgb = hexRgb(colHex);
          const g = ctx.createRadialGradient(pt.x - rDot * 0.32, pt.y - rDot * 0.32, rDot * 0.12, pt.x, pt.y, rDot);
          g.addColorStop(0, shadeRgb(rgb, 1.0, 0.55, T.dark));
          g.addColorStop(0.6, colHex);
          g.addColorStop(1, shadeRgb(rgb, 0.25, 0.0, T.dark));
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rDot, 0, TWO_PI);
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = T.bg;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          if (is3) {
            const lbl = `(${pt.a},${pt.b},${pt.c})`;
            haloText(ctx, lbl, pt.x + rDot + 4, pt.y, pt.isMid ? T.bad : T.fg, T.bg, "left", `600 9.5px ${T.mono}`);
          }
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 2.2 * pt.f, 0, TWO_PI);
          ctx.fillStyle = rgba(T.fg4, 0.32);
          ctx.fill();
        }
      }

      // Origin badge
      ctx.beginPath();
      ctx.arc(oP.x, oP.y, 2.8, 0, TWO_PI);
      ctx.fillStyle = T.fg3;
      ctx.fill();
      haloText(ctx, "O(0,0,0)", oP.x - 5, oP.y + 11, T.fg3, T.bg, "right", `500 9px ${T.mono}`);

      // Status pill top-right of 3D pane
      const pillTxt = hits === 0 ? `0 / ${fmtInt(checks)} collisions ✓` : `${hits} collisions!`;
      const pillCol = hits === 0 ? T.good : T.bad;
      ctx.font = `600 10.5px ${T.mono}`;
      const pw = ctx.measureText(pillTxt).width + 18;
      rrect(ctx, lW - pw - 14, 34, pw, 22, 999);
      ctx.fillStyle = rgba(pillCol, T.dark ? 0.20 : 0.12);
      ctx.fill();
      ctx.strokeStyle = rgba(pillCol, 0.50);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = pillCol;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(pillTxt, lW - pw * 0.5 - 14, 45);
      ctx.restore();

      // Divider
      if (!stacked) {
        ctx.strokeStyle = T.line;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(splitX + 0.5, 14); ctx.lineTo(splitX + 0.5, H - 14); ctx.stroke();
      } else {
        ctx.strokeStyle = T.line;
        ctx.beginPath(); ctx.moveTo(16, 314.5); ctx.lineTo(W - 16, 314.5); ctx.stroke();
      }

      // ---- RIGHT PANE: Base-Carry Collision Bar Chart + 1D Integer Encoding Strip
      const rx0 = stacked ? 18 : splitX + 20;
      const rx1 = W - 18;
      const ry0 = stacked ? 326 : 12;

      ctx.fillStyle = T.fg;
      ctx.font = `600 12px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("Carry collisions vs. encoding base B", rx0, ry0);

      // Bar chart over BASES = [3, 4, 5, 6, 8, 12, 24]
      const chTop = ry0 + 28, chBot = ry0 + 132;
      const chL = rx0 + 28, chR = rx1 - 8;
      const maxH = 52;
      const sw = D.behrend.sphere3.baseSweep;
      const slotW = (chR - chL) / sw.length;

      // Baseline
      ctx.strokeStyle = T.line2;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(chL, chBot); ctx.lineTo(chR, chBot); ctx.stroke();

      sw.forEach((b, i) => {
        const bx = chL + i * slotW + slotW * 0.16;
        const bw = slotW * 0.68;
        const val = is3 && state.addMid && b.base === 24 ? spInfo.midpointSignedHits : b.signedHits;
        const bh = (val / maxH) * (chBot - chTop);
        const active = is3 && i === state.baseIdx;
        const col = val > 0 ? T.bad : T.good;

        rrect(ctx, bx, chBot - Math.max(4, bh), bw, Math.max(4, bh), 4);
        ctx.fillStyle = active ? col : rgba(col, val > 0 ? 0.55 : 0.35);
        ctx.fill();
        if (active) {
          ctx.strokeStyle = T.fg;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        ctx.textAlign = "center";
        ctx.font = `${active ? "700" : "500"} 10px ${T.mono}`;
        ctx.fillStyle = active ? col : T.fg3;
        ctx.textBaseline = "bottom";
        ctx.fillText(String(val), bx + bw * 0.5, chBot - Math.max(4, bh) - 3);
        ctx.textBaseline = "top";
        ctx.fillStyle = active ? T.fg : T.fg4;
        ctx.fillText(`B=${b.base}`, bx + bw * 0.5, chBot + 5);
      });

      // Bottom half: 1D Encoded Integers on number line (e = a·B² + b·B + c)
      const nlTop = chBot + 34;
      ctx.fillStyle = T.fg;
      ctx.font = `600 11.5px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(`Encoded integers e = a·${base}² + b·${base} + c`, rx0, nlTop);

      const encs = is3
        ? (state.addMid && base === 24
            ? [...sweepEntry.encodings, 1 * base * base + 1 * base + 1].sort((a, b) => a - b)
            : sweepEntry.encodings)
        : spInfo.points.map((p) => p[0] * 1600 + p[1] * 40 + p[2]).sort((a, b) => a - b);

      const lineY = nlTop + 58;
      const lx0 = rx0 + 14, lx1 = rx1 - 14;
      const eMin = encs[0], eMax = encs[encs.length - 1];
      const xOfE = (e) => lerp(lx0, lx1, (e - eMin) / Math.max(1, eMax - eMin));

      ctx.strokeStyle = T.line2;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(lx0, lineY); ctx.lineTo(lx1, lineY); ctx.stroke();

      // If sample collision exists, draw crimson arithmetic-progression arc!
      if (is3 && hits > 0) {
        let trip = null;
        if (state.addMid && base === 24) trip = [26, 601, 1176];
        else if (sweepEntry.sampleHit) trip = sweepEntry.sampleHit.slice(0, 3).sort((a, b) => a - b);
        if (trip) {
          const x0 = xOfE(trip[0]), x1 = xOfE(trip[1]), x2 = xOfE(trip[2]);
          ctx.strokeStyle = T.bad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x0, lineY);
          ctx.quadraticCurveTo(0.5 * (x0 + x1), lineY - 30, x1, lineY);
          ctx.quadraticCurveTo(0.5 * (x1 + x2), lineY - 30, x2, lineY);
          ctx.stroke();
          haloText(ctx, `collision: ${trip.join(", ")}`, 0.5 * (x0 + x2), lineY - 36, T.bad, T.bg, "center", `600 10px ${T.mono}`);
        }
      } else {
        haloText(ctx, "zero short relations j(τ−σ) = i(ρ−σ)", 0.5 * (lx0 + lx1), lineY - 26, T.good, T.bg, "center", `600 10px ${T.mono}`);
      }

      encs.forEach((e, i) => {
        const x = xOfE(e);
        const isMidE = is3 && state.addMid && base === 24 && e === 601;
        ctx.beginPath();
        ctx.arc(x, lineY, isMidE ? 5.5 : 4.6, 0, TWO_PI);
        ctx.fillStyle = isMidE ? T.bad : hits > 0 ? T.amber : T.blue;
        ctx.fill();
        ctx.strokeStyle = T.bg;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (encs.length <= 7 || i === 0 || i === encs.length - 1 || i === 4) {
          const dy = encs.length === 7 ? [13, 25, 13, 27, 39, 13, 25][i] : (i % 2 === 0 ? 13 : 26);
          ctx.font = `${isMidE ? "700" : "500"} 9.5px ${T.mono}`;
          ctx.fillStyle = isMidE ? T.bad : T.fg2;
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          ctx.fillText(String(e), x, lineY + dy - 3);
        }
      });

      // Metrics & takeaway
      metricsEl.innerHTML =
        `<div class="rm-metric-row">` +
          `<span class="rm-kv"><span class="k">Sphere points</span><span class="v blue">${is3 ? (state.addMid ? "6 + midpoint" : "6") : "9"}</span></span>` +
          `<span class="rm-kv"><span class="k">Encoding base</span><span class="v">B = ${base}</span></span>` +
          `<span class="rm-kv"><span class="k">Relations tested</span><span class="v">${fmtInt(checks)}</span></span>` +
          `<span class="rm-kv"><span class="k">Collisions</span><span class="v ${hits === 0 ? "good" : "bad"}">${hits}</span></span>` +
        `</div>`;
      takeawayEl.innerHTML =
        hits === 0
          ? `<strong>No collisions.</strong> A straight line meets a sphere at most twice, and in base <code>${base}</code> no digit carries. None of the <code>${fmtInt(checks)}</code> short relations checked here holds.`
          : state.addMid
          ? `<strong>One point off the sphere is enough.</strong> With the midpoint <code>(1,1,1)</code>, three lines pass through three points each, for example <code>26, 601, 1176</code>. That makes <strong>${hits}</strong> forbidden relations.`
          : `<strong>The digits carry.</strong> The points are still on the sphere, but below base <code>6</code> the digits spill over into the next place, and <strong>${hits}</strong> false relations appear.`;
    }

    function drawCovering() {
      const T = readTokens();
      const W = Math.max(300, wrap.clientWidth || 860);
      const stacked = W < 650;
      const H = stacked ? 560 : 355;
      wrap.style.height = H + "px";
      const ctx = setupCanvas(canvas, W, H);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      const cov = D.covering[state.eta];
      const adv = cov.advTrajectory;
      const emp = cov.empiricalTrajectory;
      const maxS = Math.max(adv.length - 1, emp.length - 1);
      const stepNow = clamp(state.covStep, 0, maxS);
      const advCur = adv[Math.min(stepNow, adv.length - 1)];
      const empCur = emp[Math.min(stepNow, emp.length - 1)];

      const splitX = stacked ? W : Math.round(W * 0.54);

      // ---- LEFT: Target space filling curve + 120-dim cell strip
      const lx0 = 50, lx1 = (stacked ? W : splitX) - 18;
      const ly0 = 36, ly1 = (stacked ? 265 : H) - 72;

      ctx.fillStyle = T.fg;
      ctx.font = `600 12px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(stacked ? `Spanning D = ${cov.D} rows, k = ${cov.k} (η = ${cov.eta})` : `Spanning D = ${cov.D} target rows with k = ${cov.k} translates (η = ${cov.eta})`, 18, 12);

      const xOfS = (s) => lerp(lx0, lx1, s / maxS);
      const yOfD = (d) => lerp(ly1, ly0, d / cov.D);

      // Grid
      ctx.font = `500 9.5px ${T.mono}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
        const y = yOfD(frac * cov.D);
        ctx.strokeStyle = rgba(T.fg4, 0.13);
        ctx.beginPath(); ctx.moveTo(lx0, y); ctx.lineTo(lx1, y); ctx.stroke();
        ctx.fillStyle = T.fg4;
        ctx.fillText(`${Math.round(frac * 100)}%`, lx0 - 7, y);
      }

      // Target threshold (1 - 4*eta)*D
      const yTgt = yOfD(cov.targetDim);
      ctx.strokeStyle = T.good;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(lx0, yTgt); ctx.lineTo(lx1, yTgt); ctx.stroke();
      ctx.setLineDash([]);
      haloText(ctx, `target (1−4η)D = ${(100 * cov.targetFrac).toFixed(0)}%`, lx1 - 4, yTgt - 10, T.good, T.bg, "right", `600 10px ${T.mono}`);

      // Adversarial worst-case IsSpread curve
      ctx.strokeStyle = T.amber;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      adv.forEach((p, i) => {
        const x = xOfS(p.step), y = yOfD(p.dim);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Empirical F_2 translates curve
      ctx.strokeStyle = T.blue;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      emp.forEach((p, i) => {
        const x = xOfS(p.step), y = yOfD(p.dim);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Active step dots
      const drawDot = (pt, col) => {
        ctx.beginPath();
        ctx.arc(xOfS(pt.step), yOfD(pt.dim), 5, 0, TWO_PI);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = T.bg;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      };
      drawDot(advCur, T.amber);
      drawDot(empCur, T.blue);

      // Step axis labels
      ctx.font = `500 9.5px ${T.mono}`;
      ctx.fillStyle = T.fg4;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let s = 0; s <= maxS; s += Math.max(10, Math.round(maxS / 5))) {
        ctx.fillText(String(s), xOfS(s), ly1 + 6);
      }
      ctx.fillStyle = T.fg3;
      ctx.fillText("translates added (#t)", 0.5 * (lx0 + lx1), ly1 + 19);

      // 120-dimension live coverage strip at bottom of left pane
      const stripY = ly1 + 38;
      const cellW = (lx1 - lx0) / cov.D;
      const nEmp = Math.round(empCur.dim);
      const nAdv = Math.round(advCur.dim);
      for (let i = 0; i < cov.D; i++) {
        ctx.fillStyle = i < nAdv ? rgba(T.amber, 0.85) : i < nEmp ? rgba(T.blue, 0.80) : rgba(T.fg4, 0.14);
        ctx.fillRect(lx0 + i * cellW, stripY, Math.max(1, cellW - 0.8), 14);
      }
      const xTgtCell = lx0 + cov.targetDim * cellW;
      ctx.strokeStyle = T.good;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(xTgtCell, stripY - 3); ctx.lineTo(xTgtCell, stripY + 17); ctx.stroke();

      // Divider
      if (!stacked) {
        ctx.strokeStyle = T.line;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(splitX + 0.5, 14); ctx.lineTo(splitX + 0.5, H - 14); ctx.stroke();
      } else {
        ctx.strokeStyle = T.line;
        ctx.beginPath(); ctx.moveTo(16, 274.5); ctx.lineTo(W - 16, 274.5); ctx.stroke();
      }

      // ---- RIGHT: Wolsey Lyapunov Potential psi(F_t) & Invariant #t*k + psi(F_t)
      const rx0 = (stacked ? 54 : splitX + 54);
      const rx1 = W - 18;
      const ry0 = stacked ? 306 : 36;
      const ry1 = H - 36;

      ctx.fillStyle = T.fg;
      ctx.font = `600 12px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("Wolsey Lyapunov invariant: #t·k + ψ(F_t) ≤ budget", stacked ? 18 : splitX + 18, stacked ? 284 : 12);

      const yMaxL = cov.budgetDims * 1.08;
      const xR = (s) => lerp(rx0, rx1, s / maxS);
      const yL = (v) => lerp(ry1, ry0, clamp(v / yMaxL, 0, 1));

      // Budget ceiling line 5*D*log(1 + 1/eta)
      const yBud = yL(cov.budgetDims);
      ctx.strokeStyle = rgba(T.fg3, 0.55);
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(rx0, yBud); ctx.lineTo(rx1, yBud); ctx.stroke();
      ctx.setLineDash([]);
      haloText(ctx, `5D·log(1+1/η) = ${Math.round(cov.budgetDims)}`, rx1 - 4, yBud - 10, T.fg3, T.bg, "right", `600 9.5px ${T.mono}`);

      // Y ticks
      ctx.font = `500 9.5px ${T.mono}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const f of [0, 0.5, 1.0]) {
        const val = f * cov.budgetDims;
        ctx.fillStyle = T.fg4;
        ctx.fillText(String(Math.round(val)), rx0 - 6, yL(val));
      }

      // Potential psi(F_t) dropping monotonically (purple)
      ctx.strokeStyle = T.purple;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      adv.forEach((p, i) => {
        const x = xR(p.step), y = yL(p.psi);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Combined Lyapunov sum #t*k + psi(F_t) (emerald, strictly non-increasing!)
      ctx.strokeStyle = T.good;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      adv.forEach((p, i) => {
        const x = xR(p.step), y = yL(p.lyapunov);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Current marker
      ctx.beginPath(); ctx.arc(xR(advCur.step), yL(advCur.psi), 4.8, 0, TWO_PI); ctx.fillStyle = T.purple; ctx.fill();
      ctx.beginPath(); ctx.arc(xR(advCur.step), yL(advCur.lyapunov), 4.8, 0, TWO_PI); ctx.fillStyle = T.good; ctx.fill();

      haloText(ctx, "#t·k + ψ(F_t) ↓", xR(adv[Math.floor(adv.length * 0.55)].step), yL(adv[Math.floor(adv.length * 0.55)].lyapunov) - 12, T.good, T.bg, "center", `600 10px ${T.mono}`);
      haloText(ctx, "ψ(F_t)", xR(adv[Math.floor(adv.length * 0.45)].step), yL(adv[Math.floor(adv.length * 0.45)].psi) + 14, T.purple, T.bg, "center", `600 10px ${T.mono}`);

      metricsEl.innerHTML =
        `<div class="rm-metric-row">` +
          `<span class="rm-kv"><span class="k">Step #t</span><span class="v blue">${stepNow}</span></span>` +
          `<span class="rm-kv"><span class="k">Empirical span</span><span class="v blue">${empCur.dim} / ${cov.D} (${(100 * empCur.phi).toFixed(0)}%)</span></span>` +
          `<span class="rm-kv"><span class="k">Worst-case IsSpread</span><span class="v amber">${advCur.dim.toFixed(1)} / ${cov.D}</span></span>` +
          `<span class="rm-kv"><span class="k">Lyapunov sum</span><span class="v good">${Math.round(advCur.lyapunov)} ≤ ${Math.round(cov.budgetDims)}</span></span>` +
        `</div>`;
      takeawayEl.innerHTML =
        `<strong>Every pick has to help.</strong> The copies are spread evenly enough that each pick lowers <code>ψ</code> by at least <code>k</code>. In the worst case the target is reached in <code>${cov.advStepsNeeded}</code> steps, against a budget of <code>${cov.budgetSteps.toFixed(0)}</code>.`;
    }

    function draw() {
      if (state.tab === "behrend") drawBehrend();
      else drawCovering();
    }

    function setTab(t) {
      state.tab = t;
      state.playing = false;
      covPlayBtn.textContent = "▶ Run";
      tabBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === t)));
      behActs.hidden = t !== "behrend";
      behCtrl.hidden = t !== "behrend" || state.lat !== 3;
      covActs.hidden = t !== "covering";
      canvas.className = t === "behrend" ? "rm-canvas grab" : "rm-canvas";
      setLegend();
      draw();
    }

    // 3D Orbit drag on Behrend tab
    let dragging = false, lastX = 0, lastY = 0;
    canvas.addEventListener("pointerdown", (ev) => {
      if (state.tab !== "behrend") return;
      dragging = true; lastX = ev.clientX; lastY = ev.clientY;
      canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener("pointermove", (ev) => {
      if (!dragging || state.tab !== "behrend") return;
      state.yaw += (ev.clientX - lastX) * 0.011;
      state.pitch = clamp(state.pitch + (ev.clientY - lastY) * 0.011, -1.25, 1.25);
      lastX = ev.clientX; lastY = ev.clientY;
      drawBehrend();
    });
    canvas.addEventListener("pointerup", () => { dragging = false; });
    canvas.addEventListener("pointercancel", () => { dragging = false; });

    tabBtns.forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
    latBtns.forEach((b) => b.addEventListener("click", () => {
      state.lat = +b.dataset.lat;
      latBtns.forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.lat === state.lat)));
      midBtn.hidden = state.lat !== 3;
      behCtrl.hidden = state.tab !== "behrend" || state.lat !== 3;
      draw();
    }));
    midBtn.addEventListener("click", () => {
      state.addMid = !state.addMid;
      if (state.addMid) { state.baseIdx = 6; baseSl.value = "6"; baseOut.textContent = "base 24"; }
      midBtn.setAttribute("aria-pressed", String(state.addMid));
      draw();
    });
    baseSl.addEventListener("input", () => {
      state.baseIdx = +baseSl.value;
      if (state.baseIdx < 6) { state.addMid = false; midBtn.setAttribute("aria-pressed", "false"); }
      baseOut.textContent = `base ${BASES[state.baseIdx]}`;
      draw();
    });

    etaBtns.forEach((b) => b.addEventListener("click", () => {
      state.eta = b.dataset.eta;
      state.playing = false;
      covPlayBtn.textContent = "▶ Run";
      etaBtns.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.eta === state.eta)));
      const cov = D.covering[state.eta];
      state.covStep = Math.min(state.covStep, cov.advStepsNeeded);
      draw();
    }));
    covStepBtn.addEventListener("click", () => {
      const cov = D.covering[state.eta];
      const maxS = Math.max(cov.advTrajectory.length - 1, cov.empiricalTrajectory.length - 1);
      state.covStep = state.covStep >= maxS ? 0 : state.covStep + 1;
      draw();
    });
    covPlayBtn.addEventListener("click", () => {
      if (state.playing) { state.playing = false; covPlayBtn.textContent = "▶ Run"; return; }
      const cov = D.covering[state.eta];
      const maxS = Math.max(cov.advTrajectory.length - 1, cov.empiricalTrajectory.length - 1);
      state.covStep = 0;
      state.playing = true;
      covPlayBtn.textContent = "❚❚ Pause";
      let lastT = performance.now();
      function tick(now) {
        if (!state.playing || state.tab !== "covering") return;
        if (now - lastT > 70) {
          lastT = now;
          state.covStep++;
          draw();
          if (state.covStep >= maxS) {
            state.playing = false;
            covPlayBtn.textContent = "▶ Run";
            return;
          }
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });

    REDRAWS.push(draw);
    new ResizeObserver(draw).observe(shell);

    register(fig.id, (cmd) => {
      if (cmd.tab) setTab(cmd.tab);
      if (cmd.lat !== undefined) {
        state.lat = cmd.lat;
        latBtns.forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.lat === state.lat)));
        midBtn.hidden = state.lat !== 3;
        behCtrl.hidden = state.tab !== "behrend" || state.lat !== 3;
      }
      if (cmd.addMid !== undefined) {
        state.addMid = cmd.addMid;
        midBtn.setAttribute("aria-pressed", String(state.addMid));
      }
      if (cmd.base !== undefined) {
        const bi = BASES.indexOf(cmd.base);
        if (bi >= 0) { state.baseIdx = bi; baseSl.value = String(bi); baseOut.textContent = `base ${cmd.base}`; }
      }
      if (cmd.eta !== undefined) {
        state.eta = String(cmd.eta);
        etaBtns.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.eta === state.eta)));
      }
      draw();
    });

    setTab("behrend");
  }

  /* ==========================================================================
     FIGURE 5 (#rm-window): Gamma-Kernel Window Dodging (How PNT Was Deleted)
     ========================================================================== */
  function mountFig5(fig, D) {
    const shell = document.createElement("div");
    shell.className = "rm-shell";
    shell.innerHTML =
      `<div class="rm-bar">` +
        `<div class="rm-bar-group">` +
          `<div class="rm-pills" data-tabs>` +
            `<button type="button" data-tab="kernel" aria-pressed="true">One good point</button>` +
            `<button type="button" data-tab="dips" aria-pressed="false">From real primes</button>` +
          `</div>` +
        `</div>` +
        `<div class="rm-bar-group" data-kern-acts>` +
          `<button type="button" class="rm-btn" data-t="20" aria-pressed="false">t = 20 (misses)</button>` +
          `<button type="button" class="rm-btn" data-t="35" aria-pressed="true">t = 35 (99.9%)</button>` +
          `<button type="button" class="rm-btn" data-t="500" aria-pressed="false">t = 500 (closes)</button>` +
        `</div>` +
        `<div class="rm-bar-group" data-dip-acts hidden>` +
          `<div class="rm-pills" data-x-pills></div>` +
        `</div>` +
      `</div>` +
      `<div class="rm-legend" data-legend></div>` +
      `<div class="rm-canvas-wrap" data-wrap><canvas class="rm-canvas" data-canvas aria-label="Gamma-kernel window dodging and real sieved prime-error dips"></canvas></div>` +
      `<div class="rm-controls" data-kern-ctrl>` +
        `<div class="rm-slider">` +
          `<label for="rm-t-sl">Window scale t (k = ⌈t²/9⌉, weight inside [t, t²])</label>` +
          `<input id="rm-t-sl" type="range" min="15" max="600" step="1" value="35" data-tsl>` +
          `<output data-tout>t = 35</output>` +
        `</div>` +
      `</div>` +
      `<div class="rm-metrics" data-metrics></div>` +
      `<div class="rm-takeaway" data-takeaway></div>`;

    fig.insertBefore(shell, $("figcaption", fig));

    const tabBtns = all("[data-tabs] button", shell);
    const kernActs = $("[data-kern-acts]", shell);
    const dipActs = $("[data-dip-acts]", shell);
    const xPills = $("[data-x-pills]", shell);
    const tPresetBtns = all("[data-kern-acts] button", shell);
    const legendEl = $("[data-legend]", shell);
    const wrap = $("[data-wrap]", shell);
    const canvas = $("[data-canvas]", shell);
    const kernCtrl = $("[data-kern-ctrl]", shell);
    const tSl = $("[data-tsl]", shell);
    const tOut = $("[data-tout]", shell);
    const metricsEl = $("[data-metrics]", shell);
    const takeawayEl = $("[data-takeaway]", shell);

    const dipsList = D.windowDodge.realDips;
    xPills.innerHTML = dipsList
      .map((r, i) => `<button type="button" data-xi="${i}" aria-pressed="${i === 2}">X = ${r.X}</button>`)
      .join("");
    const xBtns = all("button", xPills);

    const state = {
      tab: "kernel",
      t: 35,
      xIdx: 2, // X = 2.0
    };

    function setLegend() {
      if (state.tab === "kernel") {
        legendEl.innerHTML =
          `<span><i class="rm-dot" style="background:var(--rm-blue)"></i>Weight v<sup>k</sup>e<sup>−3v</sup> (peak t²/27)</span>` +
          `<span><i class="rm-dot sq" style="background:var(--rm-good)"></i>Target window [t, t²]</span>` +
          `<span><i class="rm-dot sq" style="background:var(--rm-amber)"></i>Outer guard zones (v &lt; t, v &gt; t²)</span>`;
      } else {
        legendEl.innerHTML =
          `<span><i class="rm-dot" style="background:var(--rm-blue)"></i>Real sieved E(u) − X·E′(u) (d = 7, M = 4)</span>` +
          `<span><i class="rm-dot sq" style="background:var(--rm-good)"></i>Negative-dip region (≤ 0)</span>` +
          `<span><i class="rm-dot sq" style="background:var(--rm-amber)"></i>Exponent trade: 9ε → 8ε → 6ε</span>`;
      }
    }

    // Gamma(k + 1, rate 3) mass inside [t, t^2]: P(v > a) is the Poisson sum of e^(-3a) (3a)^j / j! for j <= k
    function gammaMass(t) {
      const k = Math.ceil((t * t) / 9);
      const tail = (a) => {
        const logA = Math.log(3 * a);
        let logTerm = -3 * a, sum = Math.exp(logTerm);
        for (let j = 1; j <= k; j++) {
          logTerm += logA - Math.log(j);
          sum += Math.exp(logTerm);
        }
        return sum;
      };
      return clamp(tail(t) - tail(t * t), 0, 1);
    }

    function drawKernel() {
      const T = readTokens();
      const W = Math.max(300, wrap.clientWidth || 860);
      const stacked = W < 650;
      const H = stacked ? 566 : 350;
      wrap.style.height = H + "px";
      const ctx = setupCanvas(canvas, W, H);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      const t = state.t;
      const k = Math.ceil((t * t) / 9);
      const peak = k / 3;
      const mass = gammaMass(t);
      const R = D.windowDodge.theory.R; // 3.5

      const splitX = stacked ? W : Math.round(W * 0.56);

      // ---- LEFT: Gamma kernel spotlight on normalized log-scale u / t^2 or linear around peak!
      const lx0 = 42, lx1 = (stacked ? W : splitX) - 18;
      const ly0 = 36, ly1 = (stacked ? 265 : H) - 38;

      ctx.fillStyle = T.fg;
      ctx.font = `600 12px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(stacked ? `v^k e^(−3v) vs. window [t, t²]  (k = ${fmtInt(k)})` : `Weight v^k e^(−3v) vs. window [t, t²]  (k = ${fmtInt(k)})`, 18, 12);

      // Show v on [0, max(peak * 2.4, t * 2.6)] capped nicely so both t and peak are clearly visible!
      const vHi = Math.min(t * t * 1.15, Math.max(peak * 2.35, t * 2.6));
      const xOfV = (v) => lerp(lx0, lx1, clamp(v / vHi, 0, 1));
      const yOfP = (p) => lerp(ly1, ly0 + 44, clamp(p, 0, 1.05)); // the top 44px hold the labels

      // Shaded regions: left guard [0, t], target window [t, min(t^2, vHi)], right guard [t^2, vHi]
      const xT = xOfV(t);
      const xT2 = xOfV(Math.min(t * t, vHi));
      ctx.fillStyle = rgba(T.amber, T.dark ? 0.14 : 0.10);
      ctx.fillRect(lx0, ly0, Math.max(0, xT - lx0), ly1 - ly0);
      ctx.fillStyle = rgba(T.good, T.dark ? 0.13 : 0.08);
      ctx.fillRect(xT, ly0, Math.max(0, xT2 - xT), ly1 - ly0);
      if (xT2 < lx1) {
        ctx.fillStyle = rgba(T.amber, T.dark ? 0.14 : 0.10);
        ctx.fillRect(xT2, ly0, lx1 - xT2, ly1 - ly0);
      }

      // Window vertical boundary at v = t
      ctx.strokeStyle = T.good;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(xT, ly0); ctx.lineTo(xT, ly1); ctx.stroke();
      if (xT2 < lx1 - 2) {
        ctx.beginPath(); ctx.moveTo(xT2, ly0); ctx.lineTo(xT2, ly1); ctx.stroke();
      }
      ctx.setLineDash([]);

      // Plot normalized kernel (v / peak)^k * exp(-3*(v - peak))
      const N = 220;
      ctx.beginPath();
      ctx.moveTo(lx0, ly1);
      for (let i = 0; i <= N; i++) {
        const v = (i / N) * vHi;
        let val = 0;
        if (v > 0) {
          const lv = k * Math.log(v / peak) - 3 * (v - peak);
          val = lv > -60 ? Math.exp(lv) : 0;
        }
        ctx.lineTo(xOfV(v), yOfP(val));
      }
      ctx.lineTo(lx1, ly1);
      ctx.closePath();
      ctx.fillStyle = rgba(T.blue, T.dark ? 0.28 : 0.18);
      ctx.fill();

      ctx.strokeStyle = T.blue;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const v = (i / N) * vHi;
        let val = 0;
        if (v > 0) {
          const lv = k * Math.log(v / peak) - 3 * (v - peak);
          val = lv > -60 ? Math.exp(lv) : 0;
        }
        const x = xOfV(v), y = yOfP(val);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Baseline & labels
      ctx.strokeStyle = T.line2;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(lx0, ly1); ctx.lineTo(lx1, ly1); ctx.stroke();

      const xPk = xOfV(peak);
      if (Math.abs(xPk - xT) < 68 && xT - lx0 > 64) {
        haloText(ctx, `v = t (${t})`, xT - 5, ly0 + 13, T.good, T.bg, "right", `600 10px ${T.mono}`);
      } else {
        haloText(ctx, `v = t (${t})`, xT + 4, ly0 + 13, T.good, T.bg, "left", `600 10px ${T.mono}`);
      }
      haloText(ctx, `peak t²/27 = ${peak.toFixed(0)}`, clamp(xPk > xT ? Math.max(xPk, xT + 56) : xPk, lx0 + 54, lx1 - 54), ly0 + 28, T.blue, T.bg, "center", `600 10px ${T.mono}`);
      haloText(ctx, `${(100 * mass).toFixed(2)}% mass in [t, t²]`, lx1 - 6, ly0 + 13, mass > 0.99 ? T.good : T.amber, T.bg, "right", `600 10.5px ${T.mono}`);

      ctx.font = `500 9.5px ${T.mono}`;
      ctx.fillStyle = T.fg4;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
        const vv = frac * vHi;
        ctx.fillText(String(Math.round(vv)), xOfV(vv), ly1 + 6);
      }
      ctx.fillStyle = T.fg3;
      ctx.fillText("v = log x₁", 0.5 * (lx0 + lx1), ly1 + 20);

      // Divider
      if (!stacked) {
        ctx.strokeStyle = T.line;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(splitX + 0.5, 14); ctx.lineTo(splitX + 0.5, H - 14); ctx.stroke();
      } else {
        ctx.strokeStyle = T.line;
        ctx.beginPath(); ctx.moveTo(16, 274.5); ctx.lineTo(W - 16, 274.5); ctx.stroke();
      }

      // ---- RIGHT: Three-Thirds Contradiction Meter (exact Lean lines 90-96!)
      const rx0 = stacked ? 18 : splitX + 20;
      const rx1 = W - 18;
      const ry0 = stacked ? 286 : 12;

      ctx.fillStyle = T.fg;
      ctx.font = `600 12px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(`Three-thirds contradiction (R = ${R.toFixed(1)}, cross t* ≈ 467)`, rx0, ry0);

      // Log ratios relative to target (k! / 3^{k+1}) e^{-t}
      const logLeft = (k + 1) * Math.log(3 / R) + 8 * t;
      const logRight = (k + 1) * Math.log(3) + 3 * t - t * t;
      const logMom = Math.log(3) + k * Math.log(3 / R) + 3 * t;
      const thresh = Math.log(1 / 3); // -1.0986
      const allPass = logLeft < thresh && logRight < thresh && logMom < thresh;

      const bars = [
        { lbl: "Left guard (v < t)", formula: "(3/R)^(k+1)·e^(8t)", lv: logLeft },
        { lbl: "Right guard (v > t²)", formula: "3^(k+1)·e^(3t−t²)", lv: logRight },
        { lbl: "Analytic moments", formula: "3·(3/R)^k·e^(3t)", lv: logMom },
      ];

      // Map log-ratio on [-1200, +900] cleanly via signed compressed scale so both tiny and huge show clearly!
      const mapLog = (lv) => {
        const s = lv >= 0 ? 1 : -1;
        const mag = Math.log10(1 + Math.abs(lv));
        return clamp(0.52 + s * (mag / 4.2) * 0.45, 0.04, 0.96);
      };
      const bx0 = rx0 + 4, bx1 = rx1 - 6;
      const xThresh = lerp(bx0, bx1, mapLog(thresh));
      const bTop = ry0 + 36;
      const bRowH = 62;

      // Threshold vertical line (< 1/3)
      ctx.strokeStyle = T.good;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(xThresh, bTop - 8); ctx.lineTo(xThresh, bTop + 3 * bRowH - 6); ctx.stroke();
      ctx.setLineDash([]);
      haloText(ctx, "← < ⅓ (safe)", xThresh - 6, bTop - 12, T.good, T.bg, "right", `600 9.5px ${T.mono}`);
      haloText(ctx, "> ⅓ →", xThresh + 6, bTop - 12, T.amber, T.bg, "left", `600 9.5px ${T.mono}`);

      bars.forEach((b, i) => {
        const y = bTop + i * bRowH;
        const ok = b.lv < thresh;
        const col = ok ? T.good : T.amber;
        const xVal = lerp(bx0, bx1, mapLog(b.lv));

        ctx.font = `600 11px ${T.sans}`;
        ctx.fillStyle = T.fg;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(b.lbl, bx0, y);

        ctx.font = `600 10.5px ${T.mono}`;
        ctx.fillStyle = col;
        ctx.textAlign = "right";
        const valTxt = b.lv < -10 ? `e^(${Math.round(b.lv)}) ✓` : b.lv < thresh ? `${Math.exp(b.lv).toFixed(3)} ✓` : `e^(+${Math.round(b.lv)})`;
        ctx.fillText(valTxt, bx1, y);

        // Track
        const ty = y + 18;
        rrect(ctx, bx0, ty, bx1 - bx0, 14, 4);
        ctx.fillStyle = rgba(T.fg4, 0.10);
        ctx.fill();

        // Bar from threshold to value
        const xMin = Math.min(xThresh, xVal);
        const bw = Math.max(4, Math.abs(xVal - xThresh));
        rrect(ctx, xMin, ty, bw, 14, 4);
        ctx.fillStyle = rgba(col, 0.85);
        ctx.fill();

        ctx.font = `500 9.5px ${T.mono}`;
        ctx.fillStyle = T.fg3;
        ctx.textAlign = "left";
        ctx.fillText(b.formula, bx0, ty + 18);
      });

      // Verdict banner
      const vy = bTop + 3 * bRowH + 8;
      rrect(ctx, rx0, vy, rx1 - rx0, 38, 8);
      ctx.fillStyle = rgba(allPass ? T.good : T.amber, T.dark ? 0.16 : 0.10);
      ctx.fill();
      ctx.strokeStyle = rgba(allPass ? T.good : T.amber, 0.45);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = `600 10px ${T.mono}`;
      ctx.fillStyle = allPass ? T.good : T.amber;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        allPass
          ? "ALL 3 TERMS < ⅓ · INTEGRAL < 0 ⇒ CONTRADICTION ✓"
          : `Weight ${mass > 0.99 ? "in place" : "not in place yet"} · drag past t ≈ 467 to close`,
        0.5 * (rx0 + rx1),
        vy + 19
      );

      metricsEl.innerHTML =
        `<div class="rm-metric-row">` +
          `<span class="rm-kv"><span class="k">Window</span><span class="v blue">[${t}, ${fmtInt(t * t)}]</span></span>` +
          `<span class="rm-kv"><span class="k">Order k = ⌈t²/9⌉</span><span class="v">${fmtInt(k)}</span></span>` +
          `<span class="rm-kv"><span class="k">Mass in window</span><span class="v ${mass > 0.99 ? "good" : "amber"}">${(100 * mass).toFixed(2)}%</span></span>` +
          `<span class="rm-kv"><span class="k">Three-thirds bound</span><span class="v ${allPass ? "good" : "amber"}">${allPass ? "All < ⅓ ✓" : "Waiting (t < 467)"}</span></span>` +
        `</div>`;
      takeawayEl.innerHTML =
        `<strong>The assumption defeats itself.</strong> Suppose the unwanted part were above <code>e<sup>−t</sup></code> on the whole window. Then the weighted sum couldn’t be negative. But once all three bars are below ⅓, it has to be. So somewhere in the window there is a good point.`;
    }

    function drawDips() {
      const T = readTokens();
      const W = Math.max(300, wrap.clientWidth || 860);
      const stacked = W < 650;
      const H = stacked ? 566 : 350;
      wrap.style.height = H + "px";
      const ctx = setupCanvas(canvas, W, H);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      const splitX = stacked ? W : Math.round(W * 0.58);
      const dip = dipsList[state.xIdx];
      const X = dip.X;
      const us = D.primes.us;
      const EM = D.primes.curves.d7_M4;
      const E1 = D.primes.curves.d7_M1;

      const pts = [];
      for (let i = 0; i < us.length; i++) {
        if (us[i] >= 4.0) pts.push({ u: us[i], v: EM[i] - X * E1[i] });
      }
      let yAbs = 0.04;
      for (const p of pts) yAbs = Math.max(yAbs, Math.abs(p.v) * 1.15);

      // ---- LEFT: Real sieved E(u) - X*E'(u) curve
      const lx0 = 54, lx1 = (stacked ? W : splitX) - 18;
      const ly0 = 36, ly1 = (stacked ? 265 : H) - 36;
      const xOfU = (u) => lerp(lx0, lx1, (u - 4.0) / (us[us.length - 1] - 4.0));
      const yOfV = (v) => lerp(ly1, ly0, (v + yAbs) / (2 * yAbs));

      ctx.fillStyle = T.fg;
      ctx.font = `600 12px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(stacked ? `Real sieved E(u) − ${X}·E′(u)  (u = log x₁)` : `Real sieved E(u) − ${X}·E′(u)  (d = 7, M = 4, u = log x₁)`, 18, 12);

      // Zero line & negative region shading
      const y0 = yOfV(0);
      ctx.fillStyle = rgba(T.good, T.dark ? 0.11 : 0.07);
      ctx.fillRect(lx0, y0, lx1 - lx0, ly1 - y0);

      ctx.strokeStyle = rgba(T.fg3, 0.5);
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(lx0, y0); ctx.lineTo(lx1, y0); ctx.stroke();

      // Y ticks
      ctx.font = `500 9.5px ${T.mono}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const v of [-yAbs * 0.75, 0, yAbs * 0.75]) {
        ctx.fillStyle = T.fg4;
        ctx.fillText(v === 0 ? "0" : (v > 0 ? "+" : "") + v.toFixed(2), lx0 - 6, yOfV(v));
      }

      // Curve
      ctx.strokeStyle = T.blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const x = xOfU(p.u), y = yOfV(p.v);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Highlight deepest dip u*
      const bx = xOfU(dip.bestU), by = yOfV(dip.minDiff);
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, TWO_PI);
      ctx.fillStyle = T.good;
      ctx.fill();
      ctx.strokeStyle = T.bg;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      haloText(ctx, `dip ${dip.minDiff.toFixed(3)} at u=${dip.bestU.toFixed(1)}`, bx + 8, by + 2, T.good, T.bg, "left", `600 10px ${T.mono}`);
      haloText(ctx, `≤ 0 on ${(100 * dip.negFraction).toFixed(1)}% of range`, lx1 - 6, ly1 - (stacked ? 32 : 14), T.good, T.bg, "right", `600 10.5px ${T.mono}`);

      // X ticks
      ctx.font = `500 9.5px ${T.mono}`;
      ctx.fillStyle = T.fg4;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const u of [4, 6, 8, 10, 12]) ctx.fillText(`u=${u}`, xOfU(u), ly1 + 6);

      // Divider
      if (!stacked) {
        ctx.strokeStyle = T.line;
        ctx.beginPath(); ctx.moveTo(splitX + 0.5, 14); ctx.lineTo(splitX + 0.5, H - 14); ctx.stroke();
      } else {
        ctx.strokeStyle = T.line;
        ctx.beginPath(); ctx.moveTo(16, 274.5); ctx.lineTo(W - 16, 274.5); ctx.stroke();
      }

      // ---- RIGHT: 3-Edition Exponent Ladder (9ε -> 8ε -> 6ε)
      const rx0 = stacked ? 18 : splitX + 20;
      const rx1 = W - 18;
      const ry0 = stacked ? 286 : 12;

      ctx.fillStyle = T.fg;
      ctx.font = `600 12px ${T.sans}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("Why the error exponent changed across editions", rx0, ry0);

      const exps = D.squeeze.exponents;
      const eCols = [T.amber, T.blue, T.good];
      const eTop = ry0 + 32;
      const eH = 82;

      exps.forEach((e, i) => {
        const y = eTop + i * eH;
        const col = eCols[i];
        rrect(ctx, rx0, y, rx1 - rx0, eH - 10, 9);
        ctx.fillStyle = rgba(col, T.dark ? 0.13 : 0.07);
        ctx.fill();
        ctx.strokeStyle = rgba(col, 0.36);
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = `700 12px ${T.sans}`;
        ctx.fillStyle = T.fg;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(e.edition, rx0 + 12, y + 9);

        ctx.font = `700 13px ${T.mono}`;
        ctx.fillStyle = col;
        ctx.textAlign = "right";
        ctx.fillText(e.bound, rx1 - 12, y + 8);

        // Proportional epsilon bar
        const bw = ((rx1 - rx0) - 24) * (e.epsCoeff / 10);
        rrect(ctx, rx0 + 12, y + 30, (rx1 - rx0) - 24, 9, 4);
        ctx.fillStyle = rgba(T.fg4, 0.12);
        ctx.fill();
        rrect(ctx, rx0 + 12, y + 30, bw, 9, 4);
        ctx.fillStyle = col;
        ctx.fill();

        ctx.font = `500 10px ${T.sans}`;
        ctx.fillStyle = T.fg2;
        ctx.textAlign = "left";
        const note = `${e.lines} · ${e.howX1}`;
        ctx.fillText(ctx.measureText(note).width > rx1 - rx0 - 24 ? note.replace(/ \(.*?\)/, "").split(";")[0] : note, rx0 + 12, y + 46);
      });

      metricsEl.innerHTML =
        `<div class="rm-metric-row">` +
          `<span class="rm-kv"><span class="k">Weight X</span><span class="v blue">${X}</span></span>` +
          `<span class="rm-kv"><span class="k">Deepest dip</span><span class="v good">${dip.minDiff.toFixed(5)} at x₁ = ${fmtInt(dip.bestX1)}</span></span>` +
          `<span class="rm-kv"><span class="k">Negative fraction</span><span class="v good">${(100 * dip.negFraction).toFixed(1)}%</span></span>` +
          `<span class="rm-kv"><span class="k">Exponent trade</span><span class="v">6ε (PNT) vs 8ε (25 lines)</span></span>` +
        `</div>`;
      takeawayEl.innerHTML =
        `<strong>A slightly weaker error, 885 lines fewer.</strong> The readable edition reaches <code>x<sup>−1/2 + 6ε</sup></code> and the compact one <code>x<sup>−1/2 + 8ε</sup></code>. The last step works with any fixed multiple of <code>ε</code>, so nothing is lost.`;
    }

    function draw() {
      if (state.tab === "kernel") drawKernel();
      else drawDips();
    }

    function setTab(tab) {
      state.tab = tab;
      tabBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === tab)));
      kernActs.hidden = tab !== "kernel";
      kernCtrl.hidden = tab !== "kernel";
      dipActs.hidden = tab !== "dips";
      setLegend();
      draw();
    }

    function setT(val) {
      state.t = clamp(Math.round(val), 15, 600);
      tSl.value = String(state.t);
      tOut.textContent = `t = ${state.t}`;
      tPresetBtns.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.t === state.t)));
      draw();
    }

    tabBtns.forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
    tPresetBtns.forEach((b) => b.addEventListener("click", () => setT(+b.dataset.t)));
    tSl.addEventListener("input", () => setT(+tSl.value));
    xBtns.forEach((b) => b.addEventListener("click", () => {
      state.xIdx = +b.dataset.xi;
      xBtns.forEach((x, i) => x.setAttribute("aria-pressed", String(i === state.xIdx)));
      draw();
    }));

    REDRAWS.push(draw);
    new ResizeObserver(draw).observe(shell);

    register(fig.id, (cmd) => {
      if (cmd.tab) setTab(cmd.tab);
      if (cmd.t !== undefined) setT(cmd.t);
      if (cmd.xIdx !== undefined) {
        state.xIdx = clamp(cmd.xIdx, 0, dipsList.length - 1);
        xBtns.forEach((x, i) => x.setAttribute("aria-pressed", String(i === state.xIdx)));
        draw();
      }
    });

    setTab("kernel");
  }

  /* ==========================================================================
     FIGURE 6 (#rm-atlas): Complete 794-Module Radial Observatory & Line-1 Cosmos
     ========================================================================== */
  function mountFig6(fig, A) {
    const { meta, world, territories, clusters, veins, files, landmarks, edges: lmEdges } = A;
    const GH_BLOB = `https://github.com/${meta.compactRepo}/blob/${meta.compactCommit}/grh-compact/`;
    const filePath = (fi) => srcPath(files[fi][0]);

    const NF = files.length;
    const NL = landmarks.length;
    const revImps = Array.from({ length: NF }, () => []);
    const fileByMod = new Map();
    for (let i = 0; i < NF; i++) {
      fileByMod.set(files[i][0], i);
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

    const PACK_HALF = 860;
    const packedCoords = files.map((f, idx) => {
      const midCol = 0.5 * (f[10] + f[11]);
      // Gentle vertical scatter by tier so the packed ribbon looks like a luminous filament!
      const tierOff = f[3] === 0 ? 0 : f[3] === 1 ? -14 : 14;
      const jitter = ((idx % 7) - 3) * 3.2;
      return { x: lerp(-PACK_HALF, PACK_HALF, midCol / meta.lineChars), y: tierOff + jitter };
    });

    const JUMPS = [
      { id: "main-rh", label: "Main.lean" },
      { id: "star-ineq", label: "(⋆)" },
      { id: "short-forms", label: "Thm A" },
      { id: "enough-forms", label: "Thm B" },
      { id: "long-forms", label: "Thm C" },
      { id: "window-dodge", label: "Window" },
      { id: "behrend", label: "Behrend" },
      { id: "prod-formula", label: "Product" },
    ];

    const shell = document.createElement("div");
    shell.className = "rm-shell";
    shell.innerHTML =
      `<div class="rm-bar">` +
        `<div class="rm-bar-group">` +
          `<div class="rm-pills" data-filter-pills>` +
            `<button type="button" data-flt="all" aria-pressed="true">All 794 modules</button>` +
            `<button type="button" data-flt="new" aria-pressed="false">src/New/ (219)</button>` +
            `<button type="button" data-flt="spine" aria-pressed="false">Spine (45)</button>` +
          `</div>` +
        `</div>` +
        `<div class="rm-bar-group">` +
          `<button type="button" class="rm-btn amber" data-pack aria-pressed="false" title="Lay the map out along the one line">Lay out on line 1</button>` +
          `<button type="button" class="rm-btn primary" data-cascade aria-pressed="false" title="Watch the proof come together, from the outside in">▶ Cascade</button>` +
          `<button type="button" class="rm-btn" data-code aria-pressed="false" title="Toggle Lean 4 / Line-1 inspector">{ } Code</button>` +
          `<button type="button" class="rm-btn" data-fs title="Fullscreen; Esc closes" aria-label="Fullscreen">⤢</button>` +
        `</div>` +
      `</div>` +
      `<div class="rm-obs-viewport" data-vp>` +
        `<canvas class="rm-canvas grab" data-canvas aria-label="Interactive 794-module radial observatory of grh-compact and OneLineRH.lean"></canvas>` +
        `<div class="rm-obs-hud-tl"><b>${fmtInt(meta.srcFiles)}</b><span class="rm-long"> modules · <b>${fmtInt(meta.codeLines)}</b> lines · <b>${fmtInt(meta.edges)}</b> imports</span> → <span class="blue">13 lines</span></div>` +
        `<div class="rm-obs-search-wrap">` +
          `<input type="search" class="rm-obs-search" data-search placeholder="Search modules…" aria-label="Search 794 Lean modules and 45 spine landmarks">` +
          `<div class="rm-obs-search-pop" data-search-pop hidden></div>` +
        `</div>` +
        `<div class="rm-obs-zoom">` +
          `<button type="button" data-z="in" title="Zoom in">+</button>` +
          `<button type="button" data-z="out" title="Zoom out">−</button>` +
          `<button type="button" data-z="reset" title="Reset view">Reset</button>` +
        `</div>` +
        `<div class="rm-obs-jumps" data-jumps>` +
          JUMPS.map((j, i) => `<button type="button" data-jump="${esc(j.id)}" aria-pressed="${i === 0}">${esc(j.label)}</button>`).join("") +
        `</div>` +
        `<div class="rm-obs-hint" data-hint hidden>Two fingers to move and zoom</div>` +
        `<aside class="rm-obs-drawer" data-drawer hidden aria-label="Lean 4 and Line-1 proof inspector"></aside>` +
      `</div>` +
      `<div class="rm-obs-foot" data-foot></div>`;

    fig.insertBefore(shell, $("figcaption", fig));

    const vp = $("[data-vp]", shell);
    const canvas = $("[data-canvas]", shell);
    const filterBtns = all("[data-filter-pills] button", shell);
    const packBtn = $("[data-pack]", shell);
    const cascadeBtn = $("[data-cascade]", shell);
    const codeBtn = $("[data-code]", shell);
    const fsBtn = $("[data-fs]", shell);
    const searchEl = $("[data-search]", shell);
    const searchPop = $("[data-search-pop]", shell);
    const jumpBtns = all("[data-jumps] button", shell);
    const drawerEl = $("[data-drawer]", shell);
    const footEl = $("[data-foot]", shell);

    const S = {
      filter: "all", // 'all' | 'new' | 'spine'
      fullscreen: false,
      drawerOpen: false,
      codeTab: "lean", // 'lean' | 'raw'
      sel: { kind: "lm", idx: lmById.get("main-rh") ?? 0 },
      hov: null,
      cam: { x: 0, y: 0, k: 0.36 },
      camTarget: null,
      unpackT: 1.0,
      unpackTarget: 1.0,
      unpackFrom: 1.0,
      unpackStart: 0,
      unpackAnim: false,
      cascading: false,
      cascadeStart: 0,
      cascadeWave: -1,
    };

    let W = 900, H = 600, fitK = 0.36;
    let atHome = true; // the whole ring or line is in view, so a new width fits it again
    const sourceCache = new Map();


    // Fast start, slow end, in both directions
    function settle(t) {
      return S.unpackTarget > 0.5 ? 1 - Math.pow(1 - t, 3) : t * t * t;
    }

    function filePos(fi) {
      const f = files[fi];
      if (S.unpackT >= 0.999) return { x: f[8], y: f[9] };
      const p = packedCoords[fi];
      const u = settle(S.unpackT);
      return { x: lerp(p.x, f[8], u), y: lerp(p.y, f[9], u) };
    }

    function lmPos(li) {
      const lm = landmarks[li];
      if (S.unpackT >= 0.999) return { x: lm.x, y: lm.y };
      const p = packedCoords[lm.fi];
      const u = settle(S.unpackT);
      return { x: lerp(p.x, lm.x, u), y: lerp(p.y, lm.y, u) };
    }

    const midY = () => H * (W < 650 ? 0.42 : 0.5); // a phone needs room for the key under the ring
    function w2s(wx, wy) {
      return { x: W * 0.5 + (wx - S.cam.x) * S.cam.k, y: midY() + (wy - S.cam.y) * S.cam.k };
    }
    function s2w(sx, sy) {
      return { x: (sx - W * 0.5) / S.cam.k + S.cam.x, y: (sy - midY()) / S.cam.k + S.cam.y };
    }

    function computeFitK() {
      const padX = W > 680 ? 250 : 72;
      const padY = 115;
      const spanR = S.filter === "spine" ? 250 : S.filter === "new" ? 440 : world.radius + 26;
      const kW = Math.max(180, W - padX) / (spanR * 2);
      const kH = Math.max(180, H - padY) / (spanR * 2);
      return clamp(Math.min(kW, kH), 0.18, 1.4);
    }

    function flyTo(wx, wy, k, instant = false) {
      atHome = false;
      if (instant || reducedMotion()) {
        S.cam.x = wx; S.cam.y = wy; S.cam.k = k; S.camTarget = null;
        draw();
      } else {
        S.camTarget = { x: wx, y: wy, k, x0: S.cam.x, y0: S.cam.y, k0: S.cam.k, t0: performance.now(), dur: 460 };
        ensureLoop();
      }
    }

    function resetView(instant = false) {
      fitK = computeFitK();
      if (S.unpackTarget < 0.5) {
        const kLine = clamp((W - 80) / (PACK_HALF * 2.08), 0.16, 0.9);
        flyTo(0, 0, kLine, instant);
      } else {
        flyTo(0, 0, fitK, instant);
      }
      atHome = true;
    }

    function togglePack(forcePacked) {
      const wantPacked = forcePacked !== undefined ? forcePacked : S.unpackTarget > 0.5;
      S.unpackFrom = S.unpackT;
      S.unpackTarget = wantPacked ? 0.0 : 1.0;
      S.unpackStart = performance.now();
      S.unpackAnim = true;
      packBtn.setAttribute("aria-pressed", String(wantPacked));
      packBtn.textContent = wantPacked ? "Back to the map" : "Lay out on line 1";
      resetView(false);
      ensureLoop();
    }

    function toggleCascade(forceOn) {
      const want = forceOn !== undefined ? forceOn : !S.cascading;
      S.cascading = want;
      cascadeBtn.setAttribute("aria-pressed", String(want));
      cascadeBtn.textContent = want ? "❚❚ Cascade" : "▶ Cascade";
      if (want) {
        const packed = S.unpackT < 0.5 || S.unpackTarget < 0.5;
        if (S.unpackTarget < 0.5) togglePack(false);
        S.cascadeStart = performance.now() + (packed && !reducedMotion() ? 900 : 0);
        S.cascadeWave = meta.maxDist + 2;
        ensureLoop();
      } else {
        S.cascadeWave = -1;
        draw();
      }
    }

    function fetchSource(fi) {
      if (sourceCache.has(fi)) return Promise.resolve(sourceCache.get(fi));
      return fetchLean(meta, filePath(fi)).then((txt) => { if (txt !== null) sourceCache.set(fi, txt); return txt; });
    }

    function renderFootAndDrawer() {
      const isLm = S.sel.kind === "lm";
      const lm = isLm ? landmarks[S.sel.idx] : null;
      const fi = isLm ? lm.fi : S.sel.idx;
      const f = files[fi];
      const fpath = filePath(fi);
      const nImps = f[12].length;
      const nRev = revImps[fi].length;

      // Update jump pills
      jumpBtns.forEach((b) => b.setAttribute("aria-pressed", String(isLm && lm.id === b.dataset.jump)));

      // Always-visible footer bar
      footEl.innerHTML =
        `<div class="rm-obs-foot-main">` +
          `<strong>${esc(isLm ? lm.t : f[0])}</strong>` +
          `<code>${esc(fpath)} · ${zh(`cols ${fmtInt(f[10])}–${fmtInt(f[11])} · ${f[4]} lines (${f[5]} code)`)} · ${nImps}↑ / ${nRev}↓</code>` +
          `<div style="margin-top:2px;font-size:11.5px;color:var(--fg3)">${esc(isLm ? lm.desc : f[13] || "Lean 4 proof module inside grh-compact.")}</div>` +
        `</div>` +
        `<button type="button" class="rm-btn" data-open-code>${S.drawerOpen ? "Hide { } Code" : "Inspect { } Code"}</button>`;

      const openBtn = $("[data-open-code]", footEl);
      if (openBtn) {
        openBtn.addEventListener("click", () => {
          S.drawerOpen = !S.drawerOpen;
          codeBtn.setAttribute("aria-pressed", String(S.drawerOpen));
          renderFootAndDrawer();
        });
      }

      drawerEl.hidden = !S.drawerOpen;
      if (!S.drawerOpen) return;

      const cached = sourceCache.get(fi);
      let codeHtml;
      if (S.codeTab === "raw") {
        const rawSrc = cached || (isLm ? lm.code : `-- ${fpath}\n-- ${zh(`cols ${f[10]}–${f[11]} on line 1 of OneLineRH.lean`)}`);
        const tup = escapeForLine1(fpath, rawSrc.slice(0, 2400));
        codeHtml = highlightRawEscapes(tup + (rawSrc.length > 2400 ? " …" : ""));
      } else {
        const showSrc = cached
          ? cached.split("\n").slice(Math.max(0, (isLm ? lm.ln : 1) - 3), (isLm ? lm.ln : 1) + 42).join("\n")
          : isLm
          ? lm.code
          : `-- ${zh(`Loading verbatim ${fpath} from GitHub…`)}`;
        codeHtml = highlightLean(showSrc);
      }

      const impsHtml = f[12]
        .slice(0, 12)
        .map((j) => `<button type="button" data-go-fi="${j}">${esc(files[j][0])}</button>`)
        .join("");
      const revHtml = revImps[fi]
        .slice(0, 12)
        .map((j) => `<button type="button" data-go-fi="${j}">${esc(files[j][0])}</button>`)
        .join("");

      drawerEl.innerHTML =
        `<div class="rm-obs-drawer-head">` +
          `<div>` +
            `<div class="rm-obs-drawer-title">${esc(isLm ? lm.t : f[0])}</div>` +
            `<div class="rm-obs-drawer-sub">${esc(fpath)}${isLm ? ` · line ${lm.ln}` : ""}</div>` +
          `</div>` +
          `<button type="button" class="rm-obs-drawer-close" data-close-drawer aria-label="Close inspector">×</button>` +
        `</div>` +
        `<div class="rm-obs-drawer-body">` +
          `<p style="margin:0 0 6px">${esc(isLm ? lm.desc : f[13] || "Lean 4 module in grh-compact.")}</p>` +
          `<div class="rm-obs-drawer-meta">` +
            `<span class="rm-obs-chip">${f[5]} code lines</span>` +
            `<span class="rm-obs-chip">${f[6]} thms</span>` +
            `<span class="rm-obs-chip">depth ${f[7]}</span>` +
            `<span class="rm-obs-chip">col ${fmtInt(f[10])}</span>` +
          `</div>` +
          `<div class="rm-obs-drawer-tabs">` +
            `<button type="button" data-ctab="lean" aria-pressed="${S.codeTab === "lean"}">Lean 4</button>` +
            `<button type="button" data-ctab="raw" aria-pressed="${S.codeTab === "raw"}">Raw Line 1</button>` +
          `</div>` +
          `<pre class="rm-obs-drawer-code${S.codeTab === "raw" ? " wrap" : ""}">${codeHtml}</pre>` +
          (impsHtml
            ? `<div class="rm-obs-link-group"><div class="rm-obs-link-lbl">Imports (${nImps})</div><div class="rm-obs-link-pills">${impsHtml}</div></div>`
            : "") +
          (revHtml
            ? `<div class="rm-obs-link-group"><div class="rm-obs-link-lbl">Imported by (${nRev})</div><div class="rm-obs-link-pills">${revHtml}</div></div>`
            : "") +
          `<a class="rm-obs-gh" href="${GH_BLOB}${fpath}${isLm ? "#L" + lm.ln : ""}" target="_blank" rel="noopener">Open verbatim file on GitHub ↗</a>` +
        `</div>`;

      $("[data-close-drawer]", drawerEl).addEventListener("click", () => {
        S.drawerOpen = false;
        codeBtn.setAttribute("aria-pressed", "false");
        renderFootAndDrawer();
      });
      all("[data-ctab]", drawerEl).forEach((b) =>
        b.addEventListener("click", () => { S.codeTab = b.dataset.ctab; renderFootAndDrawer(); })
      );
      all("[data-go-fi]", drawerEl).forEach((b) =>
        b.addEventListener("click", () => selectFile(+b.dataset.goFi, true))
      );

      if (!cached) {
        fetchSource(fi).then((txt) => {
          if (txt && S.drawerOpen && ((S.sel.kind === "lm" && landmarks[S.sel.idx].fi === fi) || (S.sel.kind === "file" && S.sel.idx === fi))) {
            renderFootAndDrawer();
          }
        });
      }
    }

    function selectLandmark(li, fly = true) {
      S.sel = { kind: "lm", idx: li };
      const p = lmPos(li);
      if (fly) flyTo(p.x, p.y, Math.max(S.cam.k, fitK * 1.45));
      renderFootAndDrawer();
      draw();
    }

    function selectFile(fi, fly = true) {
      const attached = lmsByFi.get(fi);
      if (attached && attached.length === 1) {
        selectLandmark(attached[0], fly);
        return;
      }
      S.sel = { kind: "file", idx: fi };
      const p = filePos(fi);
      if (fly) flyTo(p.x, p.y, Math.max(S.cam.k, fitK * 1.65));
      renderFootAndDrawer();
      draw();
    }

    function draw() {
      const T = loopTokens || readTokens();
      W = Math.max(300, vp.clientWidth || 880);
      H = Math.max(360, vp.clientHeight || 600);
      const ctx = setupCanvas(canvas, W, H);

      // Background
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      const u = settle(S.unpackT);
      const showLib = S.filter === "all";
      const showNew = S.filter === "all" || S.filter === "new";

      // 2. Radial Architecture Rings, Sector Arcs & Dendrogram Veins (when unpacked)
      if (u > 0.15) {
        const c = w2s(0, 0);
        ctx.save();
        ctx.globalAlpha = u;

        // Subtle outer sector boundary arcs & spokes (matching #rh-mega!)
        if (showLib) {
          const rOuter = (world.radius - 4) * S.cam.k;
          const rWall = world.wallR * S.cam.k;
          for (const tb of territories) {
            const col = T.sectors[tb.color] || T.blue;
            ctx.strokeStyle = rgba(col, 0.48);
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(c.x, c.y, rOuter, tb.a0, tb.a1);
            ctx.stroke();

            // Subtle wedge divider spoke from wall to outer rim
            ctx.strokeStyle = rgba(T.fg4, 0.12);
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(c.x + Math.cos(tb.a0) * rWall, c.y + Math.sin(tb.a0) * rWall);
            ctx.lineTo(c.x + Math.cos(tb.a0) * rOuter, c.y + Math.sin(tb.a0) * rOuter);
            ctx.stroke();
          }
        }

        // Dashed zero-backflow wall at r = 430 (0 Lib -> New, 102 New -> Lib)
        if (showNew) {
          const rWall = world.wallR * S.cam.k;
          ctx.strokeStyle = rgba(T.fg3, 0.42);
          ctx.lineWidth = 1.15;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(c.x, c.y, rWall, 0, TWO_PI);
          ctx.stroke();
          ctx.setLineDash([]);

          // Inner spine orbit guide
          ctx.strokeStyle = rgba(T.fg4, 0.16);
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(c.x, c.y, 236 * S.cam.k, 0, TWO_PI);
          ctx.stroke();
        }

        // Delicate hierarchical dendrogram veins (169 smooth radial branch curves!)
        if (veins && showNew) {
          ctx.lineWidth = Math.max(0.55, 0.85 * S.cam.k / fitK);
          for (const v of veins) {
            if (v[5] === 1 && !showLib) continue;
            const col = T.sectors[territories[v[4]].color] || T.blue;
            const p0 = w2s(v[0], v[1]);
            const p1 = w2s(v[2], v[3]);
            // Slight radial control point for graceful organic curves
            const mx = 0.5 * (p0.x + p1.x), my = 0.5 * (p0.y + p1.y);
            ctx.strokeStyle = rgba(col, 0.22);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.quadraticCurveTo(lerp(c.x, mx, 0.96), lerp(c.y, my, 0.96), p1.x, p1.y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 3. Packed Line-1 axis & zone brackets (when morphed to Line 1)
      if (u < 0.85) {
        ctx.save();
        ctx.globalAlpha = 1 - u;
        const pL = w2s(-PACK_HALF, 0), pR = w2s(PACK_HALF, 0);
        ctx.strokeStyle = rgba(T.fg3, 0.45);
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(pL.x, pL.y); ctx.lineTo(pR.x, pR.y); ctx.stroke();

        // Zone labels along Line 1
        const zones = [
          { col: 2.4e6, txt: W < 650 ? "src/Lib/ (67%)" : "src/Lib/ · cols 86k–4.97M (67%)", c: T.teal, dy: -46 },
          { col: 4967700, txt: "src/Main.lean (hinge)", c: T.blue, dy: 58 },
          { col: 6.15e6, txt: W < 650 ? "src/New/ (32%)" : "src/New/ · cols 4.97M–7.28M (32%)", c: T.amber, dy: -46 },
        ];
        for (const z of zones) {
          const wx = lerp(-PACK_HALF, PACK_HALF, z.col / meta.lineChars);
          const s = w2s(wx, 0);
          haloText(ctx, z.txt, s.x, s.y + z.dy, z.c, T.bg, "center", `600 11px ${T.mono}`);
        }
        // Column ticks
        ctx.font = `500 10px ${T.mono}`;
        ctx.fillStyle = T.fg3;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        for (const colV of [0, 1e6, 2e6, 3e6, 4e6, 5e6, 6e6, meta.lineChars]) {
          const wx = lerp(-PACK_HALF, PACK_HALF, colV / meta.lineChars);
          const s = w2s(wx, 0);
          ctx.beginPath(); ctx.moveTo(s.x, s.y + 22); ctx.lineTo(s.x, s.y + 28); ctx.stroke();
          ctx.fillText(colV === 0 ? "col 0" : colV === meta.lineChars ? "7.28M" : `${colV / 1e6}M`, s.x, s.y + 31);
        }
        ctx.restore();
      }

      // Active focus module for live bidirectional import filaments
      const activeObj = S.hov || S.sel;
      const activeFi = activeObj ? (activeObj.kind === "lm" ? landmarks[activeObj.idx].fi : activeObj.idx) : -1;
      const impSet = activeFi >= 0 ? new Set(files[activeFi][12]) : null;
      const revSet = activeFi >= 0 ? new Set(revImps[activeFi]) : null;

      // 4. Inner Spine Arcs (50 verified dependency curves converging into Main.lean)
      if (u > 0.2) {
        const c = w2s(0, 0);
        for (const [ui, vi] of lmEdges) {
          const p0w = lmPos(ui), p1w = lmPos(vi);
          const p0 = w2s(p0w.x, p0w.y), p1 = w2s(p1w.x, p1w.y);
          const mx = 0.5 * (p0.x + p1.x), my = 0.5 * (p0.y + p1.y);
          const cx = lerp(mx, c.x, 0.16), cy = lerp(my, c.y, 0.16);
          const isHot = activeObj && activeObj.kind === "lm" && (activeObj.idx === ui || activeObj.idx === vi);
          const col = isHot ? T.blue : "#c07a24";
          ctx.strokeStyle = rgba(col, isHot ? 0.85 : 0.28);
          ctx.lineWidth = isHot ? 1.85 : 0.9;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.quadraticCurveTo(cx, cy, p1.x, p1.y);
          ctx.stroke();

        }
      }

      // 5. Live Bidirectional Import Arcs for the focused/hovered module!
      if (activeFi >= 0) {
        const srcW = filePos(activeFi);
        const pSrc = w2s(srcW.x, srcW.y);
        const c = w2s(0, 0);

        // Outgoing imports (amber)
        for (const depFi of files[activeFi][12]) {
          if (files[depFi][3] === 2 && !showLib) continue;
          const dw = filePos(depFi);
          const pDst = w2s(dw.x, dw.y);
          const cx = lerp(0.5 * (pSrc.x + pDst.x), c.x, 0.22);
          const cy = lerp(0.5 * (pSrc.y + pDst.y), c.y, 0.22);
          ctx.strokeStyle = rgba(T.amber, 0.65);
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(pSrc.x, pSrc.y);
          ctx.quadraticCurveTo(cx, cy, pDst.x, pDst.y);
          ctx.stroke();
        }
        // Incoming dependents (cobalt blue)
        for (const revFi of revImps[activeFi]) {
          if (files[revFi][3] === 2 && !showLib) continue;
          const rw = filePos(revFi);
          const pRev = w2s(rw.x, rw.y);
          const cx = lerp(0.5 * (pSrc.x + pRev.x), c.x, 0.22);
          const cy = lerp(0.5 * (pSrc.y + pRev.y), c.y, 0.22);
          ctx.strokeStyle = rgba(T.blue, 0.68);
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(pRev.x, pRev.y);
          ctx.quadraticCurveTo(cx, cy, pSrc.x, pSrc.y);
          ctx.stroke();
        }
      }

      // 6. All 794 Module Stars — DELICATE, LUMINOUS, FINE POINTS (NOT blobby circles!)
      if (showNew) {
        const kScale = clamp(Math.sqrt(S.cam.k / fitK), 0.75, 2.2);
        for (let i = 0; i < NF; i++) {
          const f = files[i];
          if (f[3] === 2 && !showLib) continue;
          if (f[3] === 0 && u > 0.5) continue; // Main/Statements drawn as central singularity
          const pw = filePos(i);
          const ps = w2s(pw.x, pw.y);
          if (ps.x < -12 || ps.x > W + 12 || ps.y < -12 || ps.y > H + 12) continue;

          const col = T.sectors[territories[f[2]].color] || T.blue;
          const isFocus = i === activeFi;
          const isLinked = impSet && (impSet.has(i) || revSet.has(i));
          const cascadeLit = S.cascading && Math.abs(f[7] - S.cascadeWave) < 2.2;
          const cascadeDone = S.cascading && f[7] > S.cascadeWave + 2.2;

          // Fine logarithmic star radius: 1.5px to 3.1px at overview!
          const baseR = clamp(1.35 + Math.log10(Math.max(10, f[5])) * 0.65, 1.5, 3.1) * kScale;
          const r = isFocus ? baseR * 1.9 : cascadeLit ? baseR * 1.65 : isLinked ? baseR * 1.35 : baseR;
          const op = isFocus || cascadeLit ? 1.0 : isLinked ? 0.95 : cascadeDone ? 0.16 : 0.72;

          if (isFocus || (cascadeLit && W >= 650)) {
            ctx.beginPath();
            ctx.arc(ps.x, ps.y, r * 2.8, 0, TWO_PI);
            ctx.fillStyle = rgba(cascadeLit ? T.blue : col, 0.24);
            ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(ps.x, ps.y, r, 0, TWO_PI);
          ctx.fillStyle = rgba(isFocus ? T.blue : col, op);
          ctx.fill();
        }
      }

      // 7. Inner 45 Spine Landmarks (crisp glowing constellation stars)
      const lmCols = {
        dest: T.blue,
        spine: T.blue,
        thmA: T.amber,
        thmB: T.teal,
        thmC: T.good,
        analytic: T.sectors.orange,
        data: T.sectors.violet,
        lib: T.fg3,
      };
      const kZoom = S.cam.k / fitK;
      for (let i = 0; i < NL; i++) {
        const lm = landmarks[i];
        const pw = lmPos(i);
        const ps = w2s(pw.x, pw.y);
        if (ps.x < -20 || ps.x > W + 20 || ps.y < -20 || ps.y > H + 20) continue;

        const isSel = S.sel.kind === "lm" && S.sel.idx === i;
        const isHov = S.hov && S.hov.kind === "lm" && S.hov.idx === i;
        const isMain = lm.id === "main-rh";
        const col = lmCols[lm.g] || T.blue;
        const r = isMain ? 7.2 : isSel || isHov ? 5.6 : lm.pin ? 4.4 : 3.2;

        if (isMain || isSel || isHov) {
          ctx.beginPath();
          ctx.arc(ps.x, ps.y, r * 2.5, 0, TWO_PI);
          ctx.fillStyle = rgba(col, 0.18);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(ps.x, ps.y, r, 0, TWO_PI);
        ctx.fillStyle = isMain || isSel || isHov ? col : T.bg;
        ctx.fill();
        ctx.strokeStyle = isMain ? T.bg : col;
        ctx.lineWidth = isMain ? 2.0 : lm.pin ? 1.8 : 1.3;
        ctx.stroke();
      }

      // 8. ZERO-OVERLAP Outer Horizontal Sector Labels (with radial leader ticks!)
      if (u > 0.65 && showLib) {
        const c = w2s(0, 0);
        const rArc = (world.radius - 2) * S.cam.k;
        const rLbl = (world.radius + 18) * S.cam.k;
        const leftLabels = [], rightLabels = [];
        territories.forEach((tb, idx) => {
          const am = 0.5 * (tb.a0 + tb.a1);
          const ca = Math.cos(am), sa = Math.sin(am);
          const item = {
            idx,
            tb,
            am,
            ax: c.x + ca * rArc,
            ay: c.y + sa * rArc,
            x: c.x + ca * rLbl,
            y: c.y + sa * rLbl,
            col: T.sectors[tb.color] || T.blue,
          };
          if (ca >= 0) rightLabels.push(item);
          else leftLabels.push(item);
        });

        // Vertical anti-collision spacing on each side!
        const relaxSide = (list) => {
          list.sort((a, b) => a.y - b.y);
          const minGap = 18;
          for (let pass = 0; pass < 6; pass++) {
            for (let i = 1; i < list.length; i++) {
              const d = list[i].y - list[i - 1].y;
              if (d < minGap) {
                const push = 0.5 * (minGap - d);
                list[i - 1].y -= push;
                list[i].y += push;
              }
            }
          }
          for (const it of list) it.y = clamp(it.y, 44, H - 56);
        };
        relaxSide(leftLabels);
        relaxSide(rightLabels);

        ctx.save();
        ctx.globalAlpha = clamp((u - 0.65) / 0.35, 0, 1);
        if (W < 650) {
          const key = [...territories.keys()].map((i) => [...leftLabels, ...rightLabels].find((it) => it.idx === i)), y0 = H - 54 - 17 * Math.ceil(key.length / 2);
          key.forEach((it, i) => {
            const col = i % 2, x = col ? W * 0.5 + 6 : 6, y = y0 + 17 * (i >> 1);
            haloText(ctx, String(i + 1), c.x + Math.cos(it.am) * (rArc + 11), c.y + Math.sin(it.am) * (rArc + 11), it.col, T.bg, "center", `600 11px ${T.sans}`);
            if (kZoom < 1.3) haloText(ctx, `${i + 1}  ${zh(it.tb.short)} · ${it.tb.files}`, x, y, it.col, T.bg, "left", `500 11px ${T.sans}`);
          });
        }
        if (W >= 650) for (const [list, side] of [[rightLabels, 1], [leftLabels, -1]]) {
          for (const it of list) {
            const txt = `${it.tb.short} · ${it.tb.files}`;
            ctx.font = `600 10.5px ${T.sans}`;
            // Keep the whole label on screen while the sector it names is visible.
            const room = it.ax > 0 && it.ax < W ? ctx.measureText(txt).width + 6 : 12;
            const lx = side > 0 ? Math.min(W - room, it.x + 8) : Math.max(room, it.x - 8);
            // Delicate leader line
            ctx.strokeStyle = rgba(it.col, 0.45);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(it.ax, it.ay);
            ctx.lineTo(it.x, it.y);
            ctx.lineTo(lx - side * 3, it.y);
            ctx.stroke();

            haloText(ctx, txt, lx, it.y, it.col, T.bg, side > 0 ? "left" : "right", `600 10.5px ${T.sans}`);
          }
        }
        ctx.restore();
      }

      // 9. Subtle zero-backflow wall legend positioned cleanly at top & bottom of wall (no star clash!)
      if (W >= 650 && u > 0.7 && showNew && kZoom < 2.2) {
        const c = w2s(0, 0);
        const rWall = world.wallR * S.cam.k;
        haloText(
          ctx,
          "src/Lib/ (573)  ·  0 imports Lib → New  ·  src/New/ (219)",
          c.x,
          c.y + rWall + 14,
          T.fg3,
          T.bg,
          "center",
          `500 9.5px ${T.mono}`
        );
      }

      // 10. STRICTLY COLLISION-FREE Inner Spine Labels (AABB check!)
      if (u > 0.55) {
        const boxes = [];
        const canPlace = (x, y, w, h) => {
          const pad = 4;
          for (const b of boxes) {
            if (x - pad < b.x + b.w && x + w + pad > b.x && y - pad < b.y + b.h && y + h + pad > b.y) return false;
          }
          boxes.push({ x, y, w, h });
          return true;
        };

        // Priority order: hovered -> selected -> Main.lean -> pinned milestones -> zoomed-in landmarks
        const order = [];
        if (S.hov && S.hov.kind === "lm") order.push(S.hov.idx);
        if (S.sel.kind === "lm" && !order.includes(S.sel.idx)) order.push(S.sel.idx);
        for (let i = 0; i < NL; i++) if (landmarks[i].id === "main-rh" && !order.includes(i)) order.push(i);
        for (let i = 0; i < NL; i++) if (landmarks[i].pin && !order.includes(i)) order.push(i);
        if (kZoom > 1.55 || S.filter === "spine") {
          for (let i = 0; i < NL; i++) if (!order.includes(i)) order.push(i);
        }

        for (const li of order) {
          const lm = landmarks[li];
          const pw = lmPos(li);
          const ps = w2s(pw.x, pw.y);
          if (ps.x < 10 || ps.x > W - 10 || ps.y < 36 || ps.y > H - 48) continue;

          const isHot = (S.hov && S.hov.kind === "lm" && S.hov.idx === li) || (S.sel.kind === "lm" && S.sel.idx === li) || lm.id === "main-rh";
          const font = `${isHot ? "700" : "600"} ${lm.id === "main-rh" ? 11.5 : 10}px ${T.sans}`;
          ctx.font = font;
          const tw = ctx.measureText(lm.t).width;
          const th = 14;
          const dx = pw.x >= -10 ? 9 : -9;
          const align = pw.x >= -10 ? "left" : "right";
          const bx = align === "left" ? ps.x + dx : ps.x + dx - tw;
          const by = ps.y - th * 0.5;
          if (!isHot && !canPlace(bx, by, tw, th)) continue;
          if (isHot) boxes.push({ x: bx, y: by, w: tw, h: th });

          haloText(ctx, lm.t, ps.x + dx, ps.y, isHot ? T.blue : T.fg, T.bg, align, font);
        }

        // Hovered file star tooltip label
        if (S.hov && S.hov.kind === "file") {
          const f = files[S.hov.idx];
          const pw = filePos(S.hov.idx);
          const ps = w2s(pw.x, pw.y);
          haloText(ctx, `${f[0]} (${f[5]} lines)`, ps.x + 10, ps.y - 2, T.blue, T.bg, "left", `600 10.5px ${T.mono}`);
        }
      }
    }

    /* ---- Animation Loop (on-demand — zero idle CPU!) ---- */
    let rafId = 0, lastTick = 0, loopTokens = null;
    function ensureLoop() {
      if (rafId) return;
      rafId = requestAnimationFrame(tick);
    }
    function tick(now) {
      rafId = 0;
      let more = false;
      // Where a frame takes longer than this, the moves in between can't be seen: go straight to where they end.
      if (lastTick && now - lastTick > 180) {
        if (S.camTarget) S.camTarget.dur = 1;
        if (S.unpackAnim) S.unpackStart = now - 2000;
        if (S.cascading) S.cascadeStart = Math.min(S.cascadeStart, now);
      }
      lastTick = now;
      loopTokens = loopTokens || readTokens();
      if (S.camTarget) {
        const p = clamp((now - S.camTarget.t0) / S.camTarget.dur, 0, 1);
        const e = easeInOut(p);
        S.cam.x = lerp(S.camTarget.x0, S.camTarget.x, e);
        S.cam.y = lerp(S.camTarget.y0, S.camTarget.y, e);
        S.cam.k = lerp(S.camTarget.k0, S.camTarget.k, e);
        if (p >= 1) S.camTarget = null;
        else more = true;
      }
      if (S.unpackAnim) {
        const p = clamp((now - S.unpackStart) / (reducedMotion() ? 1 : 900), 0, 1);
        S.unpackT = lerp(S.unpackFrom, S.unpackTarget, p);
        if (p >= 1) { S.unpackT = S.unpackTarget; S.unpackAnim = false; }
        else more = true;
      }
      if (S.cascading) {
        const dt = Math.max(0, now - S.cascadeStart) / 1000;
        S.cascadeWave = meta.maxDist + 2 - dt * 5.2;
        if (S.cascadeWave < -2.5) {
          S.cascading = false;
          S.cascadeWave = -1;
          cascadeBtn.setAttribute("aria-pressed", "false");
          cascadeBtn.textContent = "▶ Cascade";
        } else {
          more = true;
        }
      }
      draw();
      if (more) ensureLoop(); else { lastTick = 0; loopTokens = null; }
    }

    /* ---- Hit-testing, Pan & Zoom ---- */
    function hitTest(sx, sy) {
      let best = null, bestD = 14;
      for (let i = 0; i < NL; i++) {
        const p = lmPos(i);
        const ps = w2s(p.x, p.y);
        const d = Math.hypot(ps.x - sx, ps.y - sy);
        if (d < bestD) { bestD = d; best = { kind: "lm", idx: i }; }
      }
      if (best) return best;
      if (S.filter === "spine") return null;
      const showLib = S.filter === "all";
      bestD = 10;
      for (let i = 0; i < NF; i++) {
        if (files[i][3] === 2 && !showLib) continue;
        const p = filePos(i);
        const ps = w2s(p.x, p.y);
        const d = Math.hypot(ps.x - sx, ps.y - sy);
        if (d < bestD) { bestD = d; best = { kind: "file", idx: i }; }
      }
      return best;
    }

    let pan = null, pinch = null, hintTimer = 0;
    const touches = new Map();
    const hintEl = $("[data-hint]", shell);
    function showHint() {
      hintEl.hidden = false;
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => { hintEl.hidden = true; }, 1800);
    }
    function pinchState() {
      const r = canvas.getBoundingClientRect();
      const [a, b] = [...touches.values()];
      return { d: Math.hypot(b.x - a.x, b.y - a.y), mx: 0.5 * (a.x + b.x) - r.left, my: 0.5 * (a.y + b.y) - r.top };
    }
    // On touch, one finger scrolls the page (touch-action: pan-y) and two move the map.
    for (const type of ["touchstart", "touchmove"]) {
      canvas.addEventListener(type, (ev) => { if (ev.touches.length >= 2 && ev.cancelable) ev.preventDefault(); }, { passive: false });
    }
    canvas.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      const r = canvas.getBoundingClientRect();
      if (ev.pointerType === "touch") {
        touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (touches.size === 2) {
          pinch = pinchState();
          pan = null;
          S.camTarget = null;
          return;
        }
        if (touches.size > 2) return;
      }
      pan = { x0: ev.clientX, y0: ev.clientY, cx0: S.cam.x, cy0: S.cam.y, moved: false, sx: ev.clientX - r.left, sy: ev.clientY - r.top };
      S.camTarget = null;
      if (ev.pointerType !== "touch" || S.fullscreen) canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener("pointermove", (ev) => {
      const r = canvas.getBoundingClientRect();
      const sx = ev.clientX - r.left, sy = ev.clientY - r.top;
      const touch = ev.pointerType === "touch";
      if (touch && touches.has(ev.pointerId)) {
        touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (pinch && touches.size === 2) {
          const now = pinchState();
          const at = s2w(pinch.mx, pinch.my);
          atHome = false;
          if (pinch.d > 4 && now.d > 4) S.cam.k = clamp((S.cam.k * now.d) / pinch.d, fitK * 0.65, 6.5);
          S.cam.x = at.x - (now.mx - W * 0.5) / S.cam.k;
          S.cam.y = at.y - (now.my - midY()) / S.cam.k;
          pinch = now;
          draw();
          return;
        }
      }
      if (pan) {
        const dx = ev.clientX - pan.x0, dy = ev.clientY - pan.y0;
        if (Math.hypot(dx, dy) > (touch ? 10 : 4)) pan.moved = true;
        if (pan.moved && touch && !S.fullscreen) {
          if (Math.abs(dx) > 26 && Math.abs(dx) > 1.4 * Math.abs(dy)) showHint();
          return;
        }
        if (pan.moved) {
          atHome = false;
          S.cam.x = pan.cx0 - dx / S.cam.k;
          S.cam.y = pan.cy0 - dy / S.cam.k;
          draw();
          return;
        }
      }
      if (touch) return;
      const h = hitTest(sx, sy);
      const changed = (h && !S.hov) || (!h && S.hov) || (h && S.hov && (h.kind !== S.hov.kind || h.idx !== S.hov.idx));
      if (changed) {
        S.hov = h;
        canvas.style.cursor = h ? "pointer" : "grab";
        draw();
      }
    });
    function dropTouch(ev) {
      touches.delete(ev.pointerId);
      if (touches.size < 2) pinch = null;
    }
    canvas.addEventListener("pointercancel", (ev) => { dropTouch(ev); pan = null; });
    canvas.addEventListener("pointerup", (ev) => {
      dropTouch(ev);
      if (!pan) return;
      const wasMoved = pan.moved;
      const r = canvas.getBoundingClientRect();
      const sx = ev.clientX - r.left, sy = ev.clientY - r.top;
      pan = null;
      if (!wasMoved) {
        const h = hitTest(sx, sy);
        if (h) {
          if (h.kind === "lm") selectLandmark(h.idx, false);
          else selectFile(h.idx, false);
        }
      }
    });
    canvas.addEventListener("pointerleave", (ev) => {
      dropTouch(ev);
      if (S.hov) { S.hov = null; draw(); }
    });
    canvas.addEventListener("wheel", (ev) => {
      if (!ev.ctrlKey && !ev.metaKey && !S.fullscreen) return; // scroll-safe unless pinch/Ctrl or fullscreen!
      ev.preventDefault();
      const r = canvas.getBoundingClientRect();
      const sx = ev.clientX - r.left, sy = ev.clientY - r.top;
      const before = s2w(sx, sy);
      const factor = Math.exp(-ev.deltaY * 0.0022);
      atHome = false;
      S.cam.k = clamp(S.cam.k * factor, fitK * 0.65, 6.5);
      const after = s2w(sx, sy);
      S.cam.x += before.x - after.x;
      S.cam.y += before.y - after.y;
      draw();
    }, { passive: false });

    /* ---- Controls wiring ---- */
    filterBtns.forEach((b) =>
      b.addEventListener("click", () => {
        S.filter = b.dataset.flt;
        filterBtns.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.flt === S.filter)));
        resetView(false);
      })
    );
    packBtn.addEventListener("click", () => togglePack());
    cascadeBtn.addEventListener("click", () => toggleCascade());
    codeBtn.addEventListener("click", () => {
      S.drawerOpen = !S.drawerOpen;
      codeBtn.setAttribute("aria-pressed", String(S.drawerOpen));
      renderFootAndDrawer();
    });
    fsBtn.addEventListener("click", () => {
      S.fullscreen = !S.fullscreen;
      fig.classList.toggle("rm-fullscreen", S.fullscreen);
      fsBtn.setAttribute("aria-pressed", String(S.fullscreen));
      setTimeout(() => resetView(true), 40);
    });
    all("[data-z]", shell).forEach((b) =>
      b.addEventListener("click", () => {
        const z = b.dataset.z;
        if (z === "in") flyTo(S.cam.x, S.cam.y, clamp(S.cam.k * 1.45, fitK * 0.7, 6.5));
        else if (z === "out") flyTo(S.cam.x, S.cam.y, clamp(S.cam.k / 1.45, fitK * 0.7, 6.5));
        else resetView(false);
      })
    );
    jumpBtns.forEach((b) =>
      b.addEventListener("click", () => {
        const li = lmById.get(b.dataset.jump);
        if (li !== undefined) selectLandmark(li, true);
      })
    );

    // Search
    searchEl.addEventListener("input", () => {
      const q = searchEl.value.trim().toLowerCase();
      if (!q) { searchPop.hidden = true; return; }
      const hits = [];
      for (let i = 0; i < NL; i++) {
        const lm = landmarks[i];
        if ((lm.t + " " + (window.zhT ? zh(lm.t) + " " : "") + lm.decl + " " + lm.mod).toLowerCase().includes(q)) {
          hits.push({ kind: "lm", idx: i, title: lm.t, sub: `${lm.mod} · ${lm.decl}` });
        }
      }
      for (let i = 0; i < NF && hits.length < 14; i++) {
        if (files[i][0].toLowerCase().includes(q)) {
          hits.push({ kind: "file", idx: i, title: files[i][0], sub: `src/${files[i][0].replace(/\./g, "/")}.lean · ${files[i][5]} lines` });
        }
      }
      if (!hits.length) { searchPop.hidden = true; return; }
      searchPop.innerHTML = hits
        .slice(0, 12)
        .map((h) => `<button type="button" class="rm-obs-search-item" data-sk="${h.kind}" data-si="${h.idx}"><span>${esc(h.title)}</span><span class="sub">${esc(h.sub)}</span></button>`)
        .join("");
      searchPop.hidden = false;
      all("button", searchPop).forEach((btn) =>
        btn.addEventListener("click", () => {
          searchPop.hidden = true;
          searchEl.value = "";
          if (btn.dataset.sk === "lm") selectLandmark(+btn.dataset.si, true);
          else selectFile(+btn.dataset.si, true);
        })
      );
    });
    document.addEventListener("click", (ev) => {
      if (!ev.target.closest(".rm-obs-search-wrap")) searchPop.hidden = true;
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && S.fullscreen) {
        S.fullscreen = false;
        fig.classList.remove("rm-fullscreen");
        fsBtn.setAttribute("aria-pressed", "false");
        setTimeout(() => resetView(true), 40);
      }
    });

    REDRAWS.push(() => { loopTokens = null; draw(); });
    new ResizeObserver(() => {
      W = Math.max(300, vp.clientWidth || 880);
      H = Math.max(360, vp.clientHeight || 600);
      fitK = computeFitK();
      if (atHome) resetView(true); else draw();
    }).observe(vp);

    register(fig.id, (cmd) => {
      if (cmd.pack !== undefined) togglePack(Boolean(cmd.pack));
      if (cmd.cascade) toggleCascade(true);
      if (cmd.filter) {
        S.filter = cmd.filter;
        filterBtns.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.flt === S.filter)));
        resetView(false);
      }
      if (cmd.lm) {
        const li = lmById.get(cmd.lm);
        if (li !== undefined) {
          if (cmd.code) { S.drawerOpen = true; codeBtn.setAttribute("aria-pressed", "true"); }
          if (cmd.raw) S.codeTab = "raw";
          selectLandmark(li, true);
        }
      }
      if (cmd.mod) {
        const fi = fileByMod.get(cmd.mod);
        if (fi !== undefined) {
          if (cmd.code) { S.drawerOpen = true; codeBtn.setAttribute("aria-pressed", "true"); }
          if (cmd.raw) S.codeTab = "raw";
          selectFile(fi, true);
        }
      }
    });

    // Initial layout & render
    W = Math.max(300, vp.clientWidth || 880);
    H = Math.max(360, vp.clientHeight || 600);
    fitK = computeFitK();
    S.cam = { x: 0, y: 0, k: fitK };
    renderFootAndDrawer();
    draw();
  }

  /* ==========================================================================
     BOOTSTRAPPER
     ========================================================================== */
  const dataFig = document.getElementById("rm-editions");
  const dataUrl = dataFig && dataFig.dataset.src;
  const atlasFig = document.getElementById("rm-atlas");
  const atlasUrl = atlasFig && atlasFig.dataset.atlas;

  if (dataUrl) {
    const dataFigs = ["rm-editions", "rm-primes", "rm-squeeze", "rm-geometry", "rm-window"].map((id) => document.getElementById(id));
    fetch(dataUrl)
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load " + dataUrl);
        return r.json();
      })
      .then((D) => {
        const [f1, f2, f3, f4, f5] = dataFigs;
        return window.inTurns([[f1, mountFig1], [f2, mountFig2], [f3, mountFig3], [f4, mountFig4], [f5, mountFig5]], ([fig, mount]) => { if (fig) mount(fig, D); });
      })
      .catch((err) => {
        console.error("[riemann-minimal] data load error:", err);
        dataFigs.filter((fig) => fig && !$(".rm-shell", fig)).forEach((fig) => window.figureFailed(fig));
      });
  }

  if (atlasFig && atlasUrl) {
    loadAtlas()
      .then((A) => window.inTurn(() => mountFig6(atlasFig, A)))
      .catch((err) => {
        console.error("[riemann-minimal] atlas load error:", err);
        if (!$(".rm-shell", atlasFig)) window.figureFailed(atlasFig);
      });
  }
})();
