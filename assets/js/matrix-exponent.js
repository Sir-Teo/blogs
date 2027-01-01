/* The map of the whole proof in "Why matrix multiplication stops at nine fourths": 28 .tex files, 48 declarations and
   21 milestones, with the LaTeX or Lean of whatever is picked. The other figures are in matrix-floor.js. */
(function () {
  'use strict';

  const map = document.getElementById('mm-map');
  if (!map || !window.QuietKit) return;
  const SRC = map.dataset.src;

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const esc = s => String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // On a Chinese page this returns the Chinese text; everywhere else it returns the text itself.
  const zh = window.zhT || String;

  function readTokens() {
    const cs = getComputedStyle(document.documentElement);
    const g = k => cs.getPropertyValue(k).trim();
    return {
      bg: g('--bg') || '#ffffff',
      subtle: g('--bg_code') || '#f3f3f2',
      fg: g('--fg') || '#282828',
      fg2: g('--fg2') || '#504945',
      fg3: g('--fg3') || '#6b6866',
      fg4: g('--fg4') || '#676767',
      fg5: g('--fg5') || '#969696',
      line: g('--line') || '#e6e5e3',
      line2: g('--line-2') || '#c8c7c4',
      blue: g('--accent') || '#0155bf',
      azure: g('--brand-azure') || '#0387e7',
      good: g('--good') || '#087353',
      amber: g('--amber') || '#8a5700',
      gold: g('--brand-amber') || '#f7a224',
      bad: g('--bad') || '#ad2111',
      purple: g('--purple') || '#8f3f71',
      teal: '#1d6f72',
      sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      serif: '"Iowan Old Style", "Newsreader", Charter, Georgia, serif',
      mono: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    };
  }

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

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
    else ctx.rect(x, y, Math.max(0, w), Math.max(0, h));
  }

  function haloText(ctx, str, x, y, color, bg, align = 'left', font = null) {
    if (font) ctx.font = font;
    ctx.textAlign = align;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = bg;
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  // The first string that fits maxW in the current font, or the last one.
  function fitLabel(ctx, maxW, ...options) {
    return options.find(s => ctx.measureText(s).width <= maxW) || options[options.length - 1];
  }

  function sizeCanvas(canvas, desktopH, mobileH) {
    const parent = canvas.parentElement;
    const w = Math.max(280, Math.round(parent.clientWidth || 860));
    const stacked = w < 620;
    const h = stacked && mobileH ? mobileH : Math.round(desktopH * clamp(w / 860, 0.78, 1.05));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.height = h + 'px';
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, stacked };
  }

  function canvasXY(canvas, evt) {
    const rect = canvas.getBoundingClientRect();
    const cx = evt.touches ? evt.touches[0].clientX : evt.clientX;
    const cy = evt.touches ? evt.touches[0].clientY : evt.clientY;
    return { x: cx - rect.left, y: cy - rect.top };
  }

  function insertShell(body, html) {
    const shell = document.createElement('div');
    shell.className = 'mm-shell';
    shell.innerHTML = html;
    body.append(shell);
    return shell;
  }

  // Runs frame(dt) once per animation frame, only while the figure is on screen.
  function animateWhileVisible(fig, state, frame) {
    let raf = 0, last = 0;
    function loop(now) {
      raf = 0;
      if (!state.visible) return;
      const dt = clamp((now - last) / 1000, 0, 0.05);
      last = now;
      frame(dt);
      raf = requestAnimationFrame(loop);
    }
    new IntersectionObserver(entries => {
      state.visible = entries[entries.length - 1].isIntersecting;
      if (state.visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    }, { threshold: 0.05 }).observe(fig);
  }

  // pointercancel fires when the browser takes a touch over to scroll the page.
  function onDragEnd(end) {
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  // Announces the figure's note after a button press, not on every frame or drag.
  function announceOnClick(shell, getText) {
    const live = document.createElement('p');
    live.className = 'visually-hidden';
    live.setAttribute('role', 'status');
    shell.appendChild(live);
    shell.addEventListener('click', e => {
      if (e.target.closest('button')) live.textContent = getText();
    });
  }

  function renderMathSafe(el) {
    if (window.BlogMath && typeof window.BlogMath.render === 'function') window.BlogMath.render(el);
  }

  // The paper's LaTeX as readable text. An excerpt that stops in the middle of a formula loses that formula.
  function typeset(tex) {
    let t = tex.trim(); const cut = /\n\.\.\.$/.test(t); if (cut) t = t.slice(0, -4);
    t = t.replace(/\\begin\{equation\}([\s\S]*?)\\end\{equation\}/g, '\\[$1\\]').replace(/\\begin\{multline\}([\s\S]*?)\\end\{multline\}/g, '\\[\\begin{gathered}$1\\end{gathered}\\]')
      .replace(/\\(?:begin|end)\{enumerate\}/g, '').replace(/\\item/g, '\n\n•').replace(/~?\\ref\{(?:\w+:)?([^}]*)\}/g, ' “$1”');
    const parts = t.split(/(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$[^$]+\$)/);
    if (cut) parts[parts.length - 1] = parts[parts.length - 1].replace(/(?:\\[([]|\$|\\begin\{)[\s\S]*$/, '').replace(/\\?\w*$/, '');
    return parts.map((p, i) => {
      if (i % 2) { const block = p.startsWith('\\['), tex = p[0] === '$' ? p.slice(1, -1) : p.slice(2, -2); return `<${block ? 'div' : 'span'} class="math-${block ? 'display' : 'inline'}" data-tex="${esc(tex.trim())}"></${block ? 'div' : 'span'}>`; }
      return esc(p).replace(/\\emph\{([^}]*)\}/g, '<em>$1</em>').replace(/~/g, ' ').replace(/\n\s*\n/g, '<br>');
    }).join('') + (cut ? ' …' : '');
  }

  function highlightLean(code) {
    const kws = new Set(['import', 'namespace', 'end', 'theorem', 'def', 'abbrev', 'structure', 'inductive',
      'private', 'by', 'let', 'in', 'have', 'obtain', 'calc', 'unfold', 'congr', 'ext', 'simp', 'only',
      'apply', 'intro', 'rw', 'rcases', 'change', 'split_ifs', 'dsimp', 'grind', 'exact', 'show', 'ring',
      'sorry', 'open', 'scoped', 'variable', 'section', 'noncomputable', 'fun', 'where', 'Prop', 'Type']);
    const lines = code.replace(/\r/g, '').split('\n');
    return lines.map((line, i) => {
      const ln = `<span class="ln">${i + 1}</span>`;
      const ci = line.indexOf('--');
      const raw = ci >= 0 ? line.slice(0, ci) : line;
      const cm = ci >= 0 ? `<span class="cm">${esc(line.slice(ci))}</span>` : '';
      const hi = esc(raw).replace(/(\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_']*\b)/g, m => {
        if (/^\d/.test(m)) return `<span class="num">${m}</span>`;
        if (kws.has(m)) return `<span class="kw">${m}</span>`;
        if (/^[A-Z]/.test(m)) return `<span class="ty">${m}</span>`;
        return m;
      });
      return ln + hi + cm;
    }).join('\n');
  }

  // The argument in fourteen steps, each in one plain sentence.
  const { L } = window.QuietKit;
  const STEPS = [
    ['lem:specialize', 'Suppose some method beats 9/4 over one field. Then there is a finite field where 9/4 is beaten too.', '假设在某个域上有方法胜过 9/4。那么一定有某个有限域，在它上面 9/4 也被打破了。'],
    ['prop:tripod', 'On a tripod, the cheapest announcement makes the ratio at most 9/4, with even arms.', '在三脚架上，广播再便宜，比值最多也就是 9/4，三臂等长时取到。'],
    ['thm:motion', 'If a corner could move, the announcement would be that cheap and nothing could beat 9/4. So, under our assumption, no corner moves.', '只要有一个角能移动，广播就会便宜到那个程度，9/4 也就不可能被打破。所以在假设之下，没有角能动。'],
    ['thm:sync', 'With everything stuck in place, one price list fits a whole family of tensors at once.', '既然一切都固定不动，一份价目表就能同时用在一整族张量上。'],
    ['thm:sphere', 'Sliding points together on a sphere reads the prices off. They follow the cheapest way to bring everything to one meeting place.', '让球面上的点相撞，就能读出价格：它等于把所有东西送到同一个会合点的最低运费。'],
    ['thm:incidence', 'Those prices limit how far apart points and the lines through them can sit.', '这些价格限制了点和经过它们的直线能隔多远。'],
    ['thm:sort', 'That is enough to build a sorting network whose cost has an exponent p below 2.', '有了这一点，就能造出一个排序网络，代价的指数 p 小于 2。'],
    ['lem:batch-table', 'Cheap sorting makes it cheap to look up many tables at once.', '排序便宜了，同时查很多张表也就便宜了。'],
    ['lem:local', 'The pieces with many connections are moved to a few frozen stations.', '连接很多的部件被搬到少数几个冻结的站点上。'],
    ['lem:macro', 'Do this over and over, and a network for many copies of a job keeps shrinking.', '反复这样做，处理一件事的许多份拷贝的网络就越压越小。'],
    ['thm:shaving', 'So each copy gets cheaper by a power of h, the logarithm of its size.', '于是每一份的代价都会降低 h 的某个幂次，h 是规模的对数。'],
    ['thm:many', 'But checking lists for repeated words has a floor that no network can get under.', '可是，检查单词表里有没有重复，有一个任何网络都越不过去的下限。'],
    ['prop:finitefield', 'Compress that very job, and it drops below its floor. That is impossible, so 9/4 stands over every finite field.', '把这件事压缩下去，代价就会跌破下限。这不可能，所以在每个有限域上 9/4 都成立。'],
    ['thm:square', 'By the first step it stands over every field. Methods that reach 9/4 were already known, so ω is exactly 9/4.', '由第一步，它在任何域上都成立。能做到 9/4 的方法已经有了，所以 ω 恰好是 9/4。'],
  ];
  const walkText = k => k < 0 ? L('Walk the argument', '一步步走完论证') : k < STEPS.length - 1 ? L(`Next step (${k + 1} of ${STEPS.length})`, `下一步（${k + 1} / ${STEPS.length}）`) : L('Start again', '从头再来');

  function initMap(fig, body, data) {
    const shell = insertShell(body, `
      <div class="mm-head">
        <div class="mm-tabs" role="group" aria-label="Highlight">
          <button type="button" data-filter="all" aria-pressed="true">All 97</button>
          <button type="button" data-filter="spine" aria-pressed="false">The argument</button>
          <button type="button" data-filter="spheres" aria-pressed="false">Tripod and spheres</button>
          <button type="button" data-filter="lean" aria-pressed="false">Lean 4</button>
        </div>
        <div class="mm-actions">
          <button type="button" class="mm-btn primary" data-walk>${walkText(-1)}</button>
          <button type="button" class="mm-btn" data-fs aria-pressed="false">Full screen</button>
        </div>
      </div>
      <div class="mm-stage" style="position:relative">
        <div class="mm-hud-tl" data-hud>21 milestones, 48 declarations, 28 files</div>
        <div class="mm-hud-tr">
          <div class="mm-search-wrap">
            <input class="mm-search" type="search" placeholder="Search (/)" aria-label="Search theorems and files" data-search>
            <div class="mm-search-pop" data-pop hidden></div>
          </div>
        </div>
        <div class="mm-hud-bl" data-zoombar>
          <button type="button" data-z="in">+</button>
          <button type="button" data-z="out">−</button>
          <button type="button" data-z="reset">Reset</button>
        </div>
        <canvas class="mm-canvas interactive" tabindex="0" role="img" aria-label="Map of the proof: files, declarations and milestones as 97 points in rings around the main theorem. The selected point is described below the map. With the map focused, Space goes to the next step of the argument and slash opens search."></canvas>
      </div>
      <div class="mm-inspector" data-inspector></div>
    `);

    announceOnClick(shell, () => { if (state.step >= 0) return STEPS[state.step][L(1, 2)]; const st = starById.get(state.selected); return `${zh(st.title)}. ${zh(st.summary)}`; });
    const canvas = shell.querySelector('canvas');
    const inspEl = shell.querySelector('[data-inspector]');
    const hudEl = shell.querySelector('[data-hud]');
    const zoomBar = shell.querySelector('[data-zoombar]');
    const searchEl = shell.querySelector('[data-search]');
    const popEl = shell.querySelector('[data-pop]');
    const filterBtns = [...shell.querySelectorAll('[data-filter]')];
    const walkBtn = shell.querySelector('[data-walk]');
    const fsBtn = shell.querySelector('[data-fs]');

    const milestones = data.proof_graph.nodes;
    const msEdges = data.proof_graph.edges;
    const paperFiles = data.paper_files || [];
    const paperDecls = data.paper_decls || [];

    // A wide ellipse, or a tall one on a phone, so that the 97 points fill the figure
    const narrow = body.clientWidth < 560, EX = narrow ? 0.92 : 1.56, EY = narrow ? 1.3 : 0.94;
    const SECTORS = {
      'Main':        { ang: -Math.PI * 0.50, col: '#10b981', colL: '#087353', label: 'Main & Corollaries' },
      'Lean 4':      { ang: -Math.PI * 0.22, col: '#34d399', colL: '#087353', label: 'Lean 4 Exact Exponent' },
      'Part I':      { ang:  Math.PI * 0.14, col: '#5ca2ff', colL: '#0155bf', label: 'Part I · Tripod & Spheres' },
      'Part II':     { ang:  Math.PI * 0.52, col: '#2dd4bf', colL: '#1d6f72', label: 'Part II · Sorting (p < 2)' },
      'Part III':    { ang:  Math.PI * 0.80, col: '#c084fc', colL: '#8f3f71', label: 'Part III · Sewn Seams' },
      'Part IV':     { ang:  Math.PI * 1.08, col: '#fbbf24', colL: '#8a5700', label: 'Part IV · Compression' },
      'Obstruction': { ang:  Math.PI * 1.32, col: '#f87171', colL: '#ad2111', label: 'Obstruction & Lists' },
    };

    const stars = [];
    const starById = new Map();

    // 1. Place 21 milestones in spacious elliptical rings around ω_F = 9/4 singularity
    const msDist = {
      'thm:square': 0,
      'cor:tight': 1, 'cor:rectangular': 1, 'lean:exact': 1, 'cor:extremal-price': 1, 'prop:finitefield': 1, 'lem:specialize': 1,
      'thm:shaving': 2, 'thm:many': 2, 'lem:macro': 2, 'lem:batch-table': 2, 'lem:core-width': 2,
      'thm:sort': 3, 'lem:local': 3, 'thm:incidence': 3, 'thm:sphere': 3,
      'thm:sync': 4, 'prop:fusion': 4, 'thm:motion': 4, 'prop:tripod': 4, 'thm:extension': 4,
    };
    const byRing = new Map();
    milestones.forEach(m => {
      const r = msDist[m.id] ?? 2;
      if (!byRing.has(r)) byRing.set(r, []);
      byRing.get(r).push(m);
    });

    const ringRadii = [0, 82, 140, 192, 232];
    milestones.forEach(m => {
      const rIdx = msDist[m.id] ?? 2;
      let x = 0, y = 0;
      if (rIdx > 0) {
        const sec = SECTORS[m.part] || SECTORS['Main'];
        const ringList = byRing.get(rIdx).filter(o => o.part === m.part);
        const pos = ringList.indexOf(m);
        const spread = Math.min(0.46, (ringList.length - 1) * 0.16);
        const ang = sec.ang + (ringList.length > 1 ? lerp(-spread, spread, pos / (ringList.length - 1)) : 0);
        const rad = ringRadii[rIdx] + (pos % 2) * 10;
        x = Math.cos(ang) * rad * EX; y = Math.sin(ang) * rad * EY;
      }
      const st = {
        id: m.id, tier: 'milestone', ring: rIdx,
        x, y, r: rIdx === 0 ? 12.5 : (m.is_lean ? 8.2 : 6.2),
        label: m.short, title: m.title, part: m.part, file: m.file, lines: m.lines,
        summary: m.summary, math: m.math, tex: m.tex || '', is_lean: !!m.is_lean,
      };
      stars.push(st); starById.set(st.id, st);
    });

    // 2. Place all 48 real declarations in the middle constellation halo (r = 266..294)
    const declsByPart = new Map();
    paperDecls.forEach(d => {
      if (!declsByPart.has(d.part)) declsByPart.set(d.part, []);
      declsByPart.get(d.part).push(d);
    });
    paperDecls.forEach((d, idx) => {
      const sec = SECTORS[d.part] || SECTORS['Main'];
      const list = declsByPart.get(d.part);
      const pos = list.indexOf(d);
      const span = d.part === 'Part I' ? 0.56 : 0.28;
      const ang = sec.ang + (list.length > 1 ? lerp(-span, span, pos / (list.length - 1)) : 0);
      const rad = 268 + (pos % 3) * 13;
      const sid = 'decl:' + idx;
      const st = {
        id: sid, rawLabel: d.id, tier: 'decl', ring: 5,
        x: Math.cos(ang) * rad * EX, y: Math.sin(ang) * rad * EY,
        r: d.kind === 'theorem' ? 4.4 : (d.kind === 'proposition' ? 3.8 : 3.0),
        label: zh(d.name).length > 26 ? zh(d.name).slice(0, 24) + '…' : zh(d.name),
        title: `${d.kind[0].toUpperCase() + d.kind.slice(1)} · ${d.name}`,
        part: d.part, file: d.file, line: d.line, lines: null,
        summary: `Formal ${d.kind} declared at line ${d.line} of build/${d.file} (label \\label{${d.id}}).`,
        math: '', tex: d.tex, refs: d.refs,
      };
      stars.push(st); starById.set(sid, st);
    });

    // 3. Place all 28 real .tex files in the outer archival rim (r = 318..336)
    const filesByPart = new Map();
    paperFiles.forEach(f => {
      if (!filesByPart.has(f.part)) filesByPart.set(f.part, []);
      filesByPart.get(f.part).push(f);
    });
    paperFiles.forEach(f => {
      const sec = SECTORS[f.part] || SECTORS['Main'];
      const list = filesByPart.get(f.part);
      const pos = list.indexOf(f);
      const span = f.part === 'Part I' ? 0.58 : 0.28;
      const ang = sec.ang + (list.length > 1 ? lerp(-span, span, pos / (list.length - 1)) : 0);
      const rad = 320 + (pos % 2) * 15;
      const sid = 'file:' + f.name;
      const st = {
        id: sid, tier: 'file', ring: 6,
        x: Math.cos(ang) * rad * EX, y: Math.sin(ang) * rad * EY,
        r: clamp(2.8 + Math.sqrt(f.lines) * 0.14, 3.2, 6.8),
        label: f.name, title: `build/${f.name} · ${f.section}`,
        part: f.part, file: f.name, lines: f.lines,
        summary: `${f.lines} lines of LaTeX (${f.decls} theorems/lemmas). Cites: ${f.cites_files.length ? f.cites_files.join(', ') : 'foundational / standalone'}.`,
        math: '', tex: '', cites_files: f.cites_files,
      };
      stars.push(st); starById.set(sid, st);
    });

    // Unified edges: milestone DAG + decl -> file + decl -> milestone
    const allEdges = [];
    const upMap = new Map(stars.map(s => [s.id, []]));
    const downMap = new Map(stars.map(s => [s.id, []]));
    function addEdge(u, v, kind) {
      if (!starById.has(u) || !starById.has(v) || u === v) return;
      allEdges.push({ u, v, kind });
      downMap.get(u).push(v);
      upMap.get(v).push(u);
    }
    msEdges.forEach(([u, v]) => addEdge(u, v, 'spine'));
    stars.filter(s => s.tier === 'decl').forEach(d => {
      addEdge('file:' + d.file, d.id, 'file');
      if (starById.has(d.rawLabel)) addEdge(d.id, d.rawLabel, 'decl');
      else {
        const msInFile = milestones.find(m => (m.proof_file || m.file) === d.file);
        if (msInFile) addEdge(d.id, msInFile.id, 'decl');
      }
    });

    const spineIds = new Set(STEPS.map(s => s[0]));

    function collectCone(start, adj) {
      const seen = new Set(), q = [...(adj.get(start) || [])];
      while (q.length) {
        const cur = q.shift();
        if (seen.has(cur)) continue;
        seen.add(cur);
        for (const nxt of (adj.get(cur) || [])) q.push(nxt);
      }
      return seen;
    }

    const state = {
      selected: 'thm:square',
      hovered: null,
      filter: 'all',
      camX: 0, camY: 0, camZ: 1,
      camTX: 0, camTY: 0, camTZ: 1,
      dragging: false, dragMoved: false, lastX: 0, lastY: 0,
      step: -1,
      leanTab: 'solution',
      visible: false,
    };

    // One step of the argument. Anything else the reader picks ends the walk.
    function walk(k) {
      state.step = k % STEPS.length; state.selected = STEPS[state.step][0]; state.filter = 'spine';
      filterBtns.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === 'spine')));
      renderInspector(); draw();
    }

    function getBaseScale(w, h) {
      return narrow ? Math.min(w / 680, h / 920) : Math.min(w / 1160, h / 730);
    }
    function worldToScreen(wx, wy, w, h) {
      const sc = getBaseScale(w, h) * state.camZ;
      return [w * 0.5 + (wx - state.camX) * sc, h * 0.52 + (wy - state.camY) * sc, sc];
    }
    function screenToWorld(sx, sy, w, h) {
      const sc = getBaseScale(w, h) * state.camZ;
      return [(sx - w * 0.5) / sc + state.camX, (sy - h * 0.52) / sc + state.camY];
    }

    function draw() {
      const T = readTokens();
      const isFS = fig.classList.contains('mm-fullscreen');
      const stageH = isFS ? Math.max(380, canvas.parentElement.clientHeight || 540) : 480;
      const { ctx, w, h } = sizeCanvas(canvas, stageH, isFS ? stageH : 500);


      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, w, h);

      const [ox, oy, sc] = worldToScreen(0, 0, w, h);

      // Concentric elliptical orbital tracks
      for (const rr of [86, 168, 258, 326]) {
        ctx.beginPath(); ctx.ellipse(ox, oy, rr * EX * sc, rr * EY * sc, 0, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(T.fg4, 0.13);
        ctx.lineWidth = 1; ctx.stroke();
      }

      const focusId = state.hovered || state.selected;
      const anc = collectCone(focusId, upMap);
      const des = collectCone(focusId, downMap);

      function isLit(st) {
        if (state.filter === 'spine') return spineIds.has(st.id);
        if (state.filter === 'spheres') return st.part === 'Part I';
        if (state.filter === 'lean') return st.id === 'lean:exact' || st.id === 'thm:square' || st.id === 'cor:rectangular';
        return st.id === focusId || anc.has(st.id) || des.has(st.id);
      }

      // Draw curved galactic dependency filaments
      const filterActive = state.filter !== 'all';
      for (const e of allEdges) {
        const su = starById.get(e.u), sv = starById.get(e.v);
        const [x1, y1] = worldToScreen(su.x, su.y, w, h);
        const [x2, y2] = worldToScreen(sv.x, sv.y, w, h);
        const mx = (x1 + x2) * 0.5 + (oy - (y1 + y2) * 0.5) * 0.06;
        const my = (y1 + y2) * 0.5 + ((x1 + x2) * 0.5 - ox) * 0.06;

        const bothFilterLit = isLit(su) && isLit(sv);
        const onUp = !filterActive && (e.v === focusId || anc.has(e.v)) && (anc.has(e.u) || e.u === focusId);
        const onDown = !filterActive && (e.u === focusId || des.has(e.u)) && (des.has(e.v) || e.v === focusId);

        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2);
        if (filterActive && bothFilterLit) {
          const fc = state.filter === 'lean' ? '#34d399' : (state.filter === 'spheres' ? '#5ca2ff' : '#fbbf24');
          ctx.strokeStyle = rgba(state.filter === 'lean' ? T.good : T.blue, 0.85);
          ctx.lineWidth = e.kind === 'spine' ? 2.2 : 1.3;
        } else if (onUp) {
          ctx.strokeStyle = rgba(T.amber, 0.65);
          ctx.lineWidth = e.kind === 'spine' ? 1.8 : 0.9;
        } else if (onDown) {
          ctx.strokeStyle = rgba(T.blue, 0.78);
          ctx.lineWidth = e.kind === 'spine' ? 1.9 : 1.0;
        } else {
          const dimA = filterActive ? 0.045 : (e.kind === 'spine' ? 0.14 : 0.065);
          ctx.strokeStyle = rgba(T.fg4, dimA);
          ctx.lineWidth = e.kind === 'spine' ? 1.0 : 0.65;
        }
        ctx.stroke();

      }

      // The 97 points first, so that labels lie on top
      const starScreen = new Map();
      for (const st of stars) {
        const [px, py] = worldToScreen(st.x, st.y, w, h);
        const sec = SECTORS[st.part] || SECTORS['Main'];
        const col = sec.colL;
        const isSel = st.id === state.selected;
        const isHov = st.id === state.hovered;
        const lit = isLit(st);
        const rad = st.r * clamp(sc * 1.15, 0.68, 1.48);
        starScreen.set(st.id, { px, py, rad, col, isSel, isHov, lit });

        ctx.globalAlpha = lit ? 1 : (0.2);
        ctx.beginPath();
        if (st.tier === 'decl') {
          // Diamond star for parsed declarations
          ctx.moveTo(px, py - rad); ctx.lineTo(px + rad, py); ctx.lineTo(px, py + rad); ctx.lineTo(px - rad, py); ctx.closePath();
        } else {
          ctx.arc(px, py, rad, 0, Math.PI * 2);
        }
        ctx.fillStyle = isSel ? (T.fg) : col;
        ctx.fill();
        if (st.tier === 'milestone' || isSel || isHov) {
          ctx.strokeStyle = isSel ? col : (T.bg);
          ctx.lineWidth = isSel ? 2.4 : 1.3; ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // Strict collision-free priority label placement!
      const placed = [
        { x: 0, y: 0, w: Math.min(w * 0.62, 430), h: 42 }, // protect top-left HUD pill
        { x: w - 180, y: 0, w: 180, h: 44 },               // protect top-right search box
        { x: 0, y: h - 42, w: 135, h: 42 },                // protect bottom-left zoom bar
      ];
      function canPlace(bx, by, bw, bh) {
        if (bx < 6 || bx + bw > w - 6 || by < 6 || by + bh > h - 6) return false;
        for (const p of placed) {
          if (bx < p.x + p.w && bx + bw > p.x && by < p.y + p.h && by + bh > p.y) return false;
        }
        return true;
      }

      // Reserve & render clean outer Sector titles first
      if (state.camZ < 1.55) {
        const secAnchors = [
          { k: 'Main',        wx: 0, wy: -322 * EY },
          { k: 'Lean 4',      wx: 275 * EX, wy: -245 * EY },
          { k: 'Part I',      wx: 342 * EX, wy: 158 * EY },
          { k: 'Part II',     wx: -15 * EX, wy: 348 * EY },
          { k: 'Part III',    wx: -308 * EX, wy: 242 * EY },
          { k: 'Part IV',     wx: -355 * EX, wy: -62 * EY },
          { k: 'Obstruction', wx: -255 * EX, wy: -265 * EY },
        ];
        ctx.font = `600 10px ${T.mono}`;
        for (const sa of secAnchors) {
          const sec = SECTORS[sa.k];
          const [lx, ly] = worldToScreen(sa.wx, sa.wy, w, h);
          const tw = ctx.measureText(sec.label).width + 10;
          const bx = clamp(lx - tw / 2, 10, w - tw - 10);
          const by = clamp(ly - 8, 44, h - 22);
          if (canPlace(bx, by, tw, 17)) {
            placed.push({ x: bx, y: by, w: tw, h: 17 });
            haloText(ctx, sec.label, bx + tw / 2, by + 9, sec.colL, T.bg, 'center', `600 10px ${T.mono}`);
          }
        }
      }

      // Priority-sorted star labels: 0 = singularity/selected/hovered, 1 = direct neighbors & lean, 2 = other milestones, 3 = zoomed decls/files
      const directNeigh = new Set([...(upMap.get(focusId) || []), ...(downMap.get(focusId) || [])]);
      const candidates = [];
      for (const st of stars) {
        const ss = starScreen.get(st.id);
        if (ss.px < 10 || ss.px > w - 10 || ss.py < 10 || ss.py > h - 10) continue;
        let pri = 99;
        if (st.id === state.selected || st.id === state.hovered || st.ring === 0) pri = 0;
        else if (st.is_lean || (st.tier === 'milestone' && directNeigh.has(st.id) && ss.lit)) pri = 1;
        else if (st.tier === 'milestone' && ss.lit) pri = 2;
        else if (st.tier === 'milestone' && !filterActive) pri = 3;
        else if (state.camZ > 1.35 && ss.lit) pri = 4;
        if (pri < 99) candidates.push({ st, ss, pri });
      }
      candidates.sort((a, b) => a.pri - b.pri || a.st.ring - b.st.ring);

      for (const { st, ss, pri } of candidates) {
        const isHero = st.ring === 0 || ss.isSel || ss.isHov;
        const fSz = st.ring === 0 ? 11.5 : (isHero ? 10.5 : (st.tier === 'milestone' ? 9.6 : 8.8));
        ctx.font = `${isHero ? '700' : '600'} ${fSz}px ${T.sans}`;
        const tw = ctx.measureText(st.label).width + (isHero ? 14 : 8);
        const bh = isHero ? 19 : 16;

        // Try above star, then below star, then right of star
        const tries = [
          [ss.px - tw / 2, ss.py - ss.rad - bh - 3],
          [ss.px - tw / 2, ss.py + ss.rad + 4],
          [ss.px + ss.rad + 5, ss.py - bh / 2],
        ];
        let chosen = null;
        for (const [tx, ty] of tries) {
          if (pri === 0 || canPlace(tx - 2, ty - 2, tw + 4, bh + 4)) {
            chosen = [clamp(tx, 6, w - tw - 6), clamp(ty, 6, h - bh - 6)];
            break;
          }
        }
        if (!chosen) continue;
        placed.push({ x: chosen[0] - 2, y: chosen[1] - 2, w: tw + 4, h: bh + 4 });

        const lx = chosen[0] + tw / 2, ly = chosen[1] + bh / 2;
        if (isHero) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          rrect(ctx, chosen[0], chosen[1], tw, bh, 9); ctx.fill();
          ctx.strokeStyle = rgba(ss.col, 0.7); ctx.lineWidth = 1.1; ctx.stroke();
          ctx.fillStyle = T.fg;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(st.label, lx, ly + 0.5);
        } else {
          const txtCol = (ss.lit ? T.fg2 : T.fg4);
          ctx.textBaseline = 'middle';
          haloText(ctx, st.label, lx, ly, txtCol, T.bg, 'center', `600 ${fSz}px ${T.sans}`);
        }
      }
      ctx.textBaseline = 'alphabetic';
    }

    function renderInspector() {
      const st = starById.get(state.selected) || starById.get('thm:square');
      const ups = (upMap.get(st.id) || []).filter(id => starById.get(id).tier === 'milestone');
      const dns = (downMap.get(st.id) || []).filter(id => starById.get(id).tier === 'milestone');

      const upHtml = ups.length
        ? `<span>Requires:</span>` + ups.map(id => `<button type="button" class="mm-insp-chip up" data-jump="${esc(id)}">← ${esc(starById.get(id).label)}</button>`).join('')
        : '';
      const dnHtml = dns.length
        ? `<span>Feeds:</span>` + dns.map(id => `<button type="button" class="mm-insp-chip down" data-jump="${esc(id)}">${esc(starById.get(id).label)} →</button>`).join('')
        : '';

      let codeBlock = '';
      if (st.is_lean) {
        const code = state.leanTab === 'solution' ? data.lean.exact_lean : data.lean.challenge_excerpt;
        codeBlock = `
          <div class="mm-insp-links" style="margin-top:2px">
            <button type="button" class="mm-btn" data-ltab="solution" aria-pressed="${state.leanTab === 'solution'}">ExactExponent.lean</button>
            <button type="button" class="mm-btn" data-ltab="challenge" aria-pressed="${state.leanTab === 'challenge'}">ComparatorChallenges/MatrixExponent.lean</button>
            <span style="font:500 10.5px var(--font-mono);color:var(--fg3)">Axioms: propext, Quot.sound, Classical.choice · enable_nanoda: false</span>
          </div>
          <div class="mm-code-box no-math" data-no-zh>${highlightLean(code)}</div>
        `;
      } else if (st.tex) {
        codeBlock = `<div class="mm-tex" data-no-zh>${typeset(st.tex)}</div>`;
      }

      const locTag = st.line ? `${st.file}:${st.line}` : (st.lines ? `${st.file} (${st.lines} lines)` : st.file);
      if (state.step >= 0 && STEPS[state.step][0] !== st.id) state.step = -1;
      walkBtn.textContent = walkText(state.step);
      inspEl.innerHTML = `
        ${state.step >= 0 ? `<p class="mm-walk">${state.step + 1}. ${STEPS[state.step][L(1, 2)]}</p>` : ''}
        <div class="mm-insp-top">
          <div class="mm-insp-title" role="heading" aria-level="3">${esc(st.title)}</div>
          <span class="mm-insp-badge">${esc(st.part)} · ${esc(locTag)}</span>
        </div>
        ${st.math ? `<div class="mm-insp-math"><span class="math-display" data-tex="${esc(zh(st.math))}">${esc(zh(st.math))}</span></div>` : ''}
        <p class="mm-insp-summary">${esc(st.summary)}</p>
        ${(upHtml || dnHtml) ? `<div class="mm-insp-links">${upHtml}${dnHtml}</div>` : ''}
        ${codeBlock}
      `;
      renderMathSafe(inspEl);
      inspEl.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => {
        state.selected = b.dataset.jump; state.filter = 'all';
        filterBtns.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === 'all')));
        renderInspector(); draw();
      }));
      inspEl.querySelectorAll('[data-ltab]').forEach(b => b.addEventListener('click', () => {
        state.leanTab = b.dataset.ltab; renderInspector();
      }));
    }

    function hitStar(pt) {
      const w = canvas.clientWidth || 860, h = canvas.clientHeight || 470;
      let best = null, bestD = 18;
      for (const st of stars) {
        const [px, py] = worldToScreen(st.x, st.y, w, h);
        const d = Math.hypot(pt.x - px, pt.y - py);
        if (d < bestD) { bestD = d; best = st.id; }
      }
      return best;
    }

    canvas.addEventListener('pointerdown', e => {
      const pt = canvasXY(canvas, e);
      state.dragging = true; state.dragMoved = false; state.lastX = pt.x; state.lastY = pt.y;
      canvas.classList.add('dragging');
    });
    window.addEventListener('pointermove', e => {
      const pt = canvasXY(canvas, e);
      if (state.dragging) {
        const dx = pt.x - state.lastX, dy = pt.y - state.lastY;
        if (Math.hypot(dx, dy) > 2) state.dragMoved = true;
        const sc = getBaseScale(canvas.clientWidth || 860, canvas.clientHeight || 480) * state.camZ;
        state.camX -= dx / sc; state.camY -= dy / sc;
        state.camTX = state.camX; state.camTY = state.camY;
        state.lastX = pt.x; state.lastY = pt.y;
        draw();
      } else if (e.target === canvas) {
        const hit = hitStar(pt);
        if (hit !== state.hovered) { state.hovered = hit; canvas.style.cursor = hit ? 'pointer' : 'grab'; draw(); }
      }
    });
    onDragEnd(e => {
      if (!state.dragging) return;
      state.dragging = false; canvas.classList.remove('dragging');
      if (!state.dragMoved && e.type === 'pointerup') {
        const hit = hitStar(canvasXY(canvas, e));
        if (hit) {
          state.selected = hit; state.filter = 'all';
          filterBtns.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === 'all')));
          renderInspector(); draw();
        }
      }
    });

    canvas.addEventListener('wheel', e => {
      if (!(e.ctrlKey || e.metaKey) && !fig.classList.contains('mm-fullscreen')) return;
      e.preventDefault();
      const pt = canvasXY(canvas, e);
      const w = canvas.clientWidth || 860, h = canvas.clientHeight || 470;
      const before = screenToWorld(pt.x, pt.y, w, h);
      const factor = e.deltaY < 0 ? 1.16 : 0.86;
      state.camZ = clamp(state.camZ * factor, 0.65, 4.5);
      const after = screenToWorld(pt.x, pt.y, w, h);
      state.camX += before[0] - after[0];
      state.camY += before[1] - after[1];
      state.camTX = state.camX; state.camTY = state.camY; state.camTZ = state.camZ;
      draw();
    }, { passive: false });

    zoomBar.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.z === 'in') state.camTZ = clamp(state.camTZ * 1.35, 0.65, 4.5);
      else if (b.dataset.z === 'out') state.camTZ = clamp(state.camTZ / 1.35, 0.65, 4.5);
      else { state.camTX = 0; state.camTY = 0; state.camTZ = 1; }
      draw();
    }));

    // Live Search popover
    searchEl.addEventListener('input', () => {
      const q = searchEl.value.trim().toLowerCase();
      if (!q) { popEl.hidden = true; return; }
      const hits = stars.filter(s =>
        s.title.toLowerCase().includes(q) || zh(s.title).toLowerCase().includes(q) || zh(s.label).toLowerCase().includes(q) || s.label.toLowerCase().includes(q) ||
        (s.file && s.file.toLowerCase().includes(q)) || (s.rawLabel && s.rawLabel.toLowerCase().includes(q))
      ).slice(0, 12);
      popEl.hidden = false;
      if (!hits.length) { popEl.innerHTML = `<div style="padding:8px;font:11px var(--font-sans);color:var(--fg3)">No matching star</div>`; return; }
      popEl.innerHTML = hits.map(s => {
        const kCls = s.tier === 'milestone' ? 'node' : (s.tier === 'decl' ? 'decl' : 'file');
        const kLbl = s.tier === 'milestone' ? 'milestone' : s.tier;
        return `<button type="button" data-pick="${esc(s.id)}"><span class="sp-k ${kCls}">${kLbl}</span><span class="sp-txt">${esc(s.title)}</span></button>`;
      }).join('');
      popEl.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => {
        const st = starById.get(b.dataset.pick);
        state.selected = st.id; state.filter = 'all';
        state.camTX = st.x * 0.62; state.camTY = st.y * 0.62; state.camTZ = Math.max(state.camTZ, 1.65);
        popEl.hidden = true; searchEl.value = '';
        renderInspector(); draw();
      }));
    });
    document.addEventListener('click', e => { if (!searchEl.parentElement.contains(e.target)) popEl.hidden = true; });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && fig.classList.contains('mm-fullscreen')) {
        fig.classList.remove('mm-fullscreen'); fsBtn.setAttribute('aria-pressed', 'false'); draw();
      }
    });
    // On the figure, so it runs before the site-wide "/" shortcut on the document.
    fig.addEventListener('keydown', e => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/' && !e.target.closest('input')) {
        e.preventDefault(); searchEl.focus();
      } else if (e.key === ' ' && e.target === canvas) {
        e.preventDefault();
        walk(state.step + 1);
      }
    });

    filterBtns.forEach(b => b.addEventListener('click', () => {
      state.filter = b.dataset.filter;
      filterBtns.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === state.filter)));
      if (state.filter === 'lean') state.selected = 'lean:exact';
      else if (state.filter === 'spheres') state.selected = 'thm:sphere';
      else if (state.filter === 'spine') state.selected = 'prop:finitefield';
      renderInspector(); draw();
    }));

    walkBtn.addEventListener('click', () => walk(state.step + 1));
    fsBtn.addEventListener('click', () => {
      const on = fig.classList.toggle('mm-fullscreen');
      fsBtn.setAttribute('aria-pressed', String(on));
      setTimeout(draw, 40);
    });

    function tick(dt) {
      let dirty = false;
      if (!state.dragging) {
        const ease = Math.min(1, dt * 8.5);
        if (Math.abs(state.camTX - state.camX) > 0.2 || Math.abs(state.camTY - state.camY) > 0.2 || Math.abs(state.camTZ - state.camZ) > 0.003) {
          state.camX += (state.camTX - state.camX) * ease;
          state.camY += (state.camTY - state.camY) * ease;
          state.camZ += (state.camTZ - state.camZ) * ease;
          dirty = true;
        }
      }
      if (dirty) draw();
    }

    new ResizeObserver(() => draw()).observe(shell);
    renderInspector(); draw(); animateWhileVisible(fig, state, tick);

    return ds => {
      if (ds.walk) { walk(0); return; }
      if (ds.filter) {
        state.filter = ds.filter;
        filterBtns.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === state.filter)));
        if (ds.filter === 'spine') state.selected = 'prop:finitefield';
      }
      if (ds.node && starById.has(ds.node)) {
        const st = starById.get(ds.node);
        state.selected = ds.node; state.filter = 'all';
        state.camTX = st.x * 0.45; state.camTY = st.y * 0.45; state.camTZ = 1.35;
        filterBtns.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === 'all')));
      }
      renderInspector(); draw();
    };
  }

  window.QuietKit.start({ 'mm-map': (body, data) => initMap(body.closest('figure'), body, data) }, () => fetch(SRC).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }));
})();
