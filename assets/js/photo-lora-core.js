/* Core helpers and Figures 1–6 for "What my camera roll taught a diffusion model".
   Zero third-party libraries — pure HiDPI Canvas, Sobel structural edge maps,
   live darkroom loupes, crop-viewfinder simulation, and cross-figure sync hub. */
(function () {
  'use strict';

  const FAM_COLORS = [
    '#d9583b', // Street
    '#1c8b6e', // Landscape
    '#d48a1c', // Kitchen
    '#7b61cc', // Animals
    '#2082c7', // Interiors
    '#cf4a7e', // Transit
    '#6b8f38', // Objects
    '#289ea8', // Motion
  ];
  const SEED_COLORS = [
    '#3b82f6', '#10b981', '#f59e0b', '#a855f7',
    '#ef4444', '#06b6d4', '#ec4899', '#84cc16',
  ];
  const VIEW_SHORT = [
    'Eye-level overcast',
    'Wide backlit',
    'Tight side-lit',
    'Low warm evening',
  ];
  const VIEW_COLORS = ['#2082c7', '#1c8b6e', '#d9583b', '#d48a1c'];

  const $ = (s, e = document) => e.querySelector(s);
  const all = (s, e = document) => [...e.querySelectorAll(s)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const fmtInt = v => Math.round(Number(v || 0)).toLocaleString('en-US');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function theme(fig) {
    const cs = getComputedStyle(fig || document.documentElement);
    const get = (k, fb) => cs.getPropertyValue(k).trim() || fb;
    return {
      bg: get('--bg', '#ffffff'),
      subtle: get('--subtle', '#f3f3f2'),
      fg: get('--fg', '#282828'),
      fg2: get('--fg-2', '#504945'),
      fg3: get('--fg-3', '#676767'),
      line: get('--line', '#e6e5e3'),
      line2: get('--line-2', '#cfcecb'),
      blue: get('--pl-blue', '#0155bf'),
      teal: get('--pl-teal', '#087353'),
      amber: get('--pl-amber', '#8a5700'),
      red: get('--pl-red', '#ad2111'),
      purple: get('--pl-purple', '#6d52b3'),
      slate: get('--pl-slate', '#647080'),
      sans: get('--font-sans', 'Inter, -apple-system, BlinkMacSystemFont, sans-serif'),
      mono: get('--font-mono', '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace'),
      serif: get('--font-serif', '"Iowan Old Style", Newsreader, Georgia, serif'),
    };
  }

  function rgba(hex, a) {
    if (!hex || !hex.startsWith('#')) return hex || `rgba(40,40,40,${a})`;
    const h = hex.length === 4
      ? [parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16), parseInt(hex[3] + hex[3], 16)]
      : [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    return `rgba(${h[0]},${h[1]},${h[2]},${a})`;
  }

  function mixHex(c1, c2, t) {
    const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const a = p(c1), b = p(c2), u = clamp(t, 0, 1);
    return `rgb(${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))})`;
  }

  function viridis(u) {
    const stops = [
      [0.00, '#1f2854'],
      [0.24, '#245d7c'],
      [0.50, '#1c8b6e'],
      [0.76, '#b7b933'],
      [1.00, '#f4d03f'],
    ];
    const t = clamp(u, 0, 1);
    for (let i = 0; i < stops.length - 1; i++) {
      if (t <= stops[i + 1][0]) {
        return mixHex(stops[i][1], stops[i + 1][1], (t - stops[i][0]) / (stops[i + 1][0] - stops[i][0]));
      }
    }
    return stops[stops.length - 1][1];
  }

  function magma(u) {
    const stops = [
      [0.00, '#13162b'],
      [0.22, '#47206c'],
      [0.48, '#9e315c'],
      [0.74, '#df6836'],
      [0.92, '#f6b148'],
      [1.00, '#fcf3b8'],
    ];
    const t = clamp(u, 0, 1);
    for (let i = 0; i < stops.length - 1; i++) {
      if (t <= stops[i + 1][0]) {
        return mixHex(stops[i][1], stops[i + 1][1], (t - stops[i][0]) / (stops[i + 1][0] - stops[i][0]));
      }
    }
    return stops[stops.length - 1][1];
  }

  // First text that fits maxW, longest first. The last one is the fallback.
  function fit(ctx, maxW, ...texts) {
    return texts.find(t => ctx.measureText(t).width <= maxW) || texts[texts.length - 1];
  }

  function setupCanvas(box, heightPx, label) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.max(280, Math.round(box.getBoundingClientRect().width || box.clientWidth || 720));
    const h = heightPx;
    let cvs = box.querySelector('canvas.pl-main-cvs');
    if (!cvs) {
      cvs = document.createElement('canvas');
      cvs.className = 'pl-main-cvs';
      cvs.setAttribute('role', 'img');
      box.appendChild(cvs);
    }
    if (label) cvs.setAttribute('aria-label', label);
    if (cvs.width !== Math.round(w * dpr) || cvs.height !== Math.round(h * dpr)) {
      cvs.width = Math.round(w * dpr);
      cvs.height = Math.round(h * dpr);
    }
    cvs.style.height = h + 'px';
    const ctx = cvs.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { cvs, ctx, w, h, dpr };
  }

  function observeWidth(node, fn) {
    if (typeof ResizeObserver === 'undefined') return;
    let last = 0;
    new ResizeObserver(() => {
      const w = Math.round(node.getBoundingClientRect().width || 0);
      if (w > 0 && Math.abs(w - last) >= 4) {
        last = w;
        fn();
      }
    }).observe(node);
  }

  function makeShell(fig, legItems, actionsHtml = '') {
    let body = $('.pl-body', fig);
    if (!body) {
      body = document.createElement('div');
      body.className = 'pl-body';
      const cap = $('figcaption', fig);
      if (cap) fig.insertBefore(body, cap);
      else fig.appendChild(body);
    }
    body.innerHTML =
      `<div class="pl-head"><div class="pl-legend"></div><div class="pl-actions pills">${actionsHtml}</div></div>` +
      `<div class="pl-subpills pills" hidden></div>` +
      `<div class="pl-stage"></div>` +
      `<p class="pl-readout"></p><p class="visually-hidden" role="status"></p>`;
    fig.classList.add('ready');
    const legend = $('.pl-legend', body);
    const setLegend = items => {
      legend.innerHTML = items.map(([cls, label, col]) =>
        col
          ? `<span><i style="background:${col}" aria-hidden="true"></i>${esc(label)}</span>`
          : `<span class="${cls}"><i aria-hidden="true"></i>${esc(label)}</span>`
      ).join('');
    };
    setLegend(legItems);
    // The readout also follows hover and animation, so announce it only after a click.
    const status = $('[role="status"]', body);
    let announce = 0;
    body.addEventListener('click', () => {
      clearTimeout(announce);
      announce = setTimeout(() => {
        status.textContent = $('.pl-readout', body).innerText.replace(/\s+/g, ' ').trim();
      }, 250);
    });
    return {
      body,
      head: $('.pl-head', body),
      legend,
      setLegend,
      actions: $('.pl-actions', body),
      subpills: $('.pl-subpills', body),
      stage: $('.pl-stage', body),
      out: $('.pl-readout', body),
    };
  }

  // Image cache for crisp sheets & full-res tiles
  const imgCache = new Map();
  function loadImage(url) {
    if (imgCache.has(url)) return imgCache.get(url);
    const p = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => (img.decode ? img.decode().then(() => resolve(img), () => resolve(img)) : resolve(img));
      img.onerror = () => reject(new Error('Failed to load ' + url));
      img.src = url;
    });
    imgCache.set(url, p);
    return p;
  }

  function sheetUrl(dataPath, promptIndex) {
    return `${dataPath}/sheets/p${String(promptIndex).padStart(3, '0')}.webp`;
  }

  function tileBgStyle(el, dataPath, sampleIndex) {
    const promptIndex = Math.floor(sampleIndex / 8);
    const seedIndex = sampleIndex % 8;
    el.style.backgroundImage = `url("${sheetUrl(dataPath, promptIndex)}")`;
    el.style.backgroundPosition = `${(seedIndex % 4) * (100 / 3)}% ${Math.floor(seedIndex / 4) * 100}%`;
  }

  const whenNear = window.whenNear || ((fig, fn) => fn());
  const figureFailed = fig => { if (window.figureFailed) window.figureFailed(fig); };

  // Like tileBgStyle, but holds the image requests until the figure is close.
  function tileLoader(fig, dataPath) {
    let near = false;
    const waiting = new Map();
    whenNear(fig, () => {
      near = true;
      waiting.forEach((idx, el) => tileBgStyle(el, dataPath, idx));
      waiting.clear();
    });
    return (el, idx) => {
      if (near) tileBgStyle(el, dataPath, idx);
      else waiting.set(el, idx);
    };
  }

  // The rows scroll sideways on phones, so bring the pressed pill into its row.
  function showPressed(strip) {
    const b = $('button[aria-pressed="true"]', strip);
    if (!b || strip.scrollWidth <= strip.clientWidth) return;
    const row = strip.getBoundingClientRect(), r = b.getBoundingClientRect();
    if (r.left < row.left) strip.scrollLeft += r.left - row.left - 24;
    else if (r.right > row.right) strip.scrollLeft += r.right - row.right + 24;
  }

  function wallCoords(sampleIndex) {
    const promptIndex = Math.floor(sampleIndex / 8);
    const seedIndex = sampleIndex % 8;
    const col = Math.floor(promptIndex / 32) * 8 + seedIndex; // 0..63
    const row = promptIndex % 32; // 0..31
    return { col, row, promptIndex, seedIndex };
  }

  function rankClass(rank) {
    return rank === 1 ? 'hit' : rank <= 5 ? 'near' : 'miss';
  }

  // =========================================================================
  // FIGURE 1: First 16 Darkroom Contact Sheet & Luminance Loupe (#pl-hero)
  // =========================================================================
  function buildHero(fig, D, dataPath) {
    const F16 = D.vd.first16;
    const ui = makeShell(fig, [
      ['blue', 'Columns = 4 fixed prompts'],
      ['amber', 'Gold dot = essay callout'],
    ], `
      <button type="button" data-col="-1" aria-pressed="true">All 16</button>
      <button type="button" data-col="0" aria-pressed="false">Wet street</button>
      <button type="button" data-col="1" aria-pressed="false">Mountain lake</button>
      <button type="button" data-col="2" aria-pressed="false">Dog by window</button>
      <button type="button" data-col="3" aria-pressed="false">Noodles</button>
    `);

    const wrap = document.createElement('div');
    wrap.className = 'pl-obs-wrap';
    const grid = document.createElement('div');
    grid.className = 'pl-hero-grid';

    const sheet = document.createElement('div');
    sheet.className = 'pl-hero-sheet';
    const colHdr = document.createElement('div');
    colHdr.className = 'pl-hero-colhdr';
    F16.labels.forEach((lbl, c) => {
      const sp = document.createElement('span');
      sp.textContent = lbl;
      sp.dataset.c = c;
      colHdr.appendChild(sp);
    });
    sheet.appendChild(colHdr);

    const imgUrl = `${dataPath}/first-sixteen.webp`;
    const tiles = F16.tiles.map(t => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pl-hero-tile';
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', `#${t.order}: ${t.label}, seed ${t.seed}`);
      btn.style.backgroundImage = `url("${imgUrl}")`;
      btn.style.backgroundPosition = `${t.col * (100 / 3)}% ${t.row * (100 / 3)}%`;
      btn.innerHTML = `<span class="ht-idx">#${String(t.order).padStart(2, '0')}</span>` +
        (t.note ? `<span class="ht-pin" title="${esc(t.note)}"></span>` : '');
      sheet.appendChild(btn);
      return btn;
    });

    const loupe = document.createElement('div');
    loupe.className = 'pl-hero-loupe';
    loupe.innerHTML = `
      <div class="pl-hero-preview"><span class="hp-badge"></span></div>
      <p class="pl-hero-prompt"></p>
      <p class="pl-hero-note" hidden></p>
      <div class="pl-luma-bar" title="16-bin luminance histogram (shadows → highlights)"></div>
    `;
    const preview = $('.pl-hero-preview', loupe);
    const badge = $('.hp-badge', loupe);
    const promptEl = $('.pl-hero-prompt', loupe);
    const noteEl = $('.pl-hero-note', loupe);
    const lumaEl = $('.pl-luma-bar', loupe);
    preview.style.backgroundImage = `url("${imgUrl}")`;

    grid.append(sheet, loupe);
    wrap.appendChild(grid);
    ui.stage.appendChild(wrap);

    let activeIdx = 0;
    let filterCol = -1;

    function render() {
      const t = F16.tiles[activeIdx];
      tiles.forEach((btn, i) => {
        btn.setAttribute('aria-pressed', String(i === activeIdx));
        btn.classList.toggle('dim', filterCol >= 0 && F16.tiles[i].col !== filterCol);
      });
      all('span', colHdr).forEach((sp, c) => {
        sp.classList.toggle('active', c === t.col);
      });
      preview.style.backgroundPosition = `${t.col * (100 / 3)}% ${t.row * (100 / 3)}%`;
      badge.textContent = `#${String(t.order).padStart(2, '0')} · seed ${t.seed}`;
      promptEl.textContent = t.prompt;
      if (t.note) {
        noteEl.hidden = false;
        noteEl.textContent = t.note;
      } else {
        noteEl.hidden = true;
      }
      lumaEl.innerHTML = t.luma_hist.map(v =>
        `<i style="height:${Math.max(8, Math.round(v * 100))}%"></i>`
      ).join('');
      ui.out.innerHTML =
        `<span><strong>Frame #${String(t.order).padStart(2, '0')} / 16</strong> · ${esc(t.label)} · <span class="mono">seed ${t.seed}</span></span>` +
        `<span>Mean luminance <strong>${t.luma_mean}</strong> · 256×256 · 12 steps · CFG 1.0</span>`;
    }

    tiles.forEach((btn, i) => {
      btn.addEventListener('click', () => { activeIdx = i; render(); });
      // Zero movement means the page scrolled under a still pointer, as after a jump link.
      btn.addEventListener('mousemove', ev => {
        if (i !== activeIdx && (ev.movementX || ev.movementY)) { activeIdx = i; render(); }
      });
    });
    all('button[data-col]', ui.actions).forEach(btn => {
      btn.addEventListener('click', () => {
        filterCol = Number(btn.dataset.col);
        all('button[data-col]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        if (filterCol >= 0 && F16.tiles[activeIdx].col !== filterCol) {
          activeIdx = filterCol;
        }
        render();
      });
    });

    render();
    return {
      select: i => { activeIdx = clamp(i, 0, 15); filterCol = -1; all('button[data-col]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.col === '-1'))); render(); },
    };
  }

  // =========================================================================
  // FIGURE 2: 2,048-Image Contact Wall & Floating Magnifier Loupe (#pl-wall)
  // =========================================================================
  function buildWall(fig, D, dataPath, hub) {
    const { atlas, neighbors } = D;
    const scenes = atlas.prompts.filter((_, i) => i % 4 === 0).map(r => r.scene);
    const ui = makeShell(fig, atlas.families.map((f, i) => ['', f, FAM_COLORS[i]]), `
      <button type="button" data-lens="all" aria-pressed="true">All 2,048</button>
      <button type="button" data-lens="seed" aria-pressed="false">Shared seed</button>
      <button type="button" data-lens="camera" aria-pressed="false">Camera phrase</button>
      <button type="button" data-lens="misses" aria-pressed="false">CLIP misses (280)</button>
      <button type="button" data-lens="library" aria-pressed="false">Library ≥ 0.85</button>
    `);

    const wrap = document.createElement('div');
    wrap.className = 'pl-obs-wrap';
    wrap.style.cursor = 'crosshair';
    const cbox = document.createElement('div');
    cbox.className = 'pl-canvas-box';

    const card = document.createElement('div');
    card.className = 'pl-obs-card';
    card.hidden = true;
    card.innerHTML = `<div class="oc-main"><div class="oc-thumb"></div><div class="oc-info"><div class="oc-top"><span class="oc-dot"></span><span class="oc-title"></span></div><div class="oc-meta"></div><div class="oc-sub"></div></div></div>`;

    wrap.append(cbox, card);
    ui.stage.appendChild(wrap);

    let wallImg = null;
    let lens = 'all';
    let activeSeed = 1; // 20261210
    let activeCam = 0;
    let selectedIdx = 0;
    let hoveredIdx = -1;

    function rebuildSubpills() {
      if (lens === 'seed') {
        ui.subpills.hidden = false;
        ui.subpills.innerHTML = `<span class="pl-sublbl">Highlight noise field</span>` +
          atlas.seeds.map((s, i) =>
            `<button type="button" data-s="${i}" aria-pressed="${i === activeSeed}"><span class="dot" style="background:${SEED_COLORS[i]}"></span>${s}</button>`
          ).join('');
        all('button[data-s]', ui.subpills).forEach(b => {
          b.onclick = () => { activeSeed = Number(b.dataset.s); rebuildSubpills(); draw(); };
        });
      } else if (lens === 'camera') {
        ui.subpills.hidden = false;
        ui.subpills.innerHTML = `<span class="pl-sublbl">Camera &amp; light</span>` +
          VIEW_SHORT.map((v, i) =>
            `<button type="button" data-c="${i}" aria-pressed="${i === activeCam}"><span class="dot" style="background:${VIEW_COLORS[i]}"></span>${esc(v)}</button>`
          ).join('');
        all('button[data-c]', ui.subpills).forEach(b => {
          b.onclick = () => { activeCam = Number(b.dataset.c); rebuildSubpills(); draw(); };
        });
      } else {
        ui.subpills.hidden = true;
        ui.subpills.innerHTML = '';
      }
    }

    function matchesLens(idx) {
      if (lens === 'all') return true;
      if (lens === 'seed') return idx % 8 === activeSeed;
      if (lens === 'camera') return Math.floor(idx / 8) % 4 === activeCam;
      if (lens === 'misses') return atlas.points[idx][2] > 1;
      if (lens === 'library') return neighbors.gallery_cosines[idx] >= 0.85;
      return true;
    }

    function layoutMetrics(w) {
      const padL = 8, padR = 8, padT = 26, padB = 10;
      const wallW = w - padL - padR;
      const wallH = Math.round(wallW * 0.5);
      return { padL, padT, wallW, wallH, totalH: padT + wallH + padB };
    }

    function draw() {
      const w = Math.max(300, Math.round(cbox.getBoundingClientRect().width || 720));
      const m = layoutMetrics(w);
      const { ctx } = setupCanvas(cbox, m.totalH,
        'Contact sheet of all 2,048 generated images, in eight vertical bands, one per subject family. The gallery below shows the same images by subject.');

      ctx.fillStyle = '#0b0f17';
      ctx.fillRect(0, 0, w, m.totalH);

      const bandW = m.wallW / 8;
      // Family header bar
      ctx.font = `600 11px ${theme(fig).sans}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      atlas.families.forEach((fam, f) => {
        const bx = m.padL + f * bandW;
        ctx.fillStyle = FAM_COLORS[f];
        ctx.fillRect(bx + 2, 4, bandW - 4, 3);
        ctx.fillStyle = 'rgba(236,241,250,0.88)';
        ctx.fillText(w < 520 && fam.length > 7 ? `${fam.slice(0, 5)}.` : fam, bx + bandW / 2, 16, bandW - 4);
      });

      if (wallImg) {
        ctx.drawImage(wallImg, m.padL, m.padT, m.wallW, m.wallH);
      } else {
        ctx.fillStyle = '#151c29';
        ctx.fillRect(m.padL, m.padT, m.wallW, m.wallH);
      }

      // Dim non-matching tiles when a lens is active
      const cellW = m.wallW / 64;
      const cellH = m.wallH / 32;
      let matchCount = 0;
      if (lens !== 'all') {
        ctx.fillStyle = 'rgba(7, 10, 16, 0.78)';
        for (let i = 0; i < 2048; i++) {
          if (matchesLens(i)) {
            matchCount++;
          } else {
            const { col, row } = wallCoords(i);
            ctx.fillRect(m.padL + col * cellW, m.padT + row * cellH, cellW + 0.4, cellH + 0.4);
          }
        }
        // Subtle glow outline on highlights for sparse lenses
        if (lens === 'misses' || lens === 'library') {
          ctx.strokeStyle = lens === 'misses' ? 'rgba(248,113,113,0.75)' : 'rgba(251,191,36,0.82)';
          ctx.lineWidth = 0.85;
          for (let i = 0; i < 2048; i++) {
            if (!matchesLens(i)) continue;
            const { col, row } = wallCoords(i);
            ctx.strokeRect(m.padL + col * cellW + 0.4, m.padT + row * cellH + 0.4, cellW - 0.8, cellH - 0.8);
          }
        }
      } else {
        matchCount = 2048;
      }

      // Vertical family band separators & horizontal 4-camera subject dividers
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      for (let f = 1; f < 8; f++) {
        const x = Math.round(m.padL + f * bandW) + 0.5;
        ctx.beginPath(); ctx.moveTo(x, m.padT); ctx.lineTo(x, m.padT + m.wallH); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      for (let s = 1; s < 8; s++) {
        const y = Math.round(m.padT + s * 4 * cellH) + 0.5;
        ctx.beginPath(); ctx.moveTo(m.padL, y); ctx.lineTo(m.padL + m.wallW, y); ctx.stroke();
      }

      // Active & hovered markers
      const drawMark = (idx, stroke, lw) => {
        if (idx < 0) return;
        const { col, row } = wallCoords(idx);
        const x = m.padL + col * cellW;
        const y = m.padT + row * cellH;
        ctx.strokeStyle = '#090c12';
        ctx.lineWidth = lw + 2;
        ctx.strokeRect(x - 1, y - 1, cellW + 2, cellH + 2);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.strokeRect(x - 1, y - 1, cellW + 2, cellH + 2);
      };
      drawMark(selectedIdx, '#fbbf24', 2);
      if (hoveredIdx >= 0 && hoveredIdx !== selectedIdx) {
        drawMark(hoveredIdx, '#7cc4ff', 1.6);
      }

      // Readout
      const idx = hoveredIdx >= 0 ? hoveredIdx : selectedIdx;
      const p = atlas.prompts[Math.floor(idx / 8)];
      const pt = atlas.points[idx];
      const cos = neighbors.gallery_cosines[idx];
      const lensText = lens === 'all'
        ? '2,048 generated tiles · 8 bands × 32 rows × 8 seeds'
        : lens === 'seed'
          ? `Seed ${atlas.seeds[activeSeed]} across all 256 prompts (${matchCount} tiles)`
          : lens === 'camera'
            ? `${VIEW_SHORT[activeCam]} across all 64 subjects (${matchCount} tiles)`
            : lens === 'misses'
              ? `${matchCount} non-#1 CLIP retrievals (Transit accounts for 84)`
              : `${matchCount} tiles with nearest training photo cosine ≥ 0.85`;
      ui.out.innerHTML =
        `<span><strong>${esc(p.scene)}</strong> · ${esc(VIEW_SHORT[Math.floor(idx / 8) % 4])} · <span class="mono">seed ${atlas.seeds[idx % 8]}</span> · CLIP <span class="${pt[2] === 1 ? 'teal' : 'red'}">#${pt[2]}/64</span> · Lib <strong>${cos.toFixed(3)}</strong></span>` +
        `<span>${esc(lensText)}</span>`;
    }

    function updateCard(idx, clientX) {
      if (idx < 0) { card.hidden = true; return; }
      const p = atlas.prompts[Math.floor(idx / 8)];
      const pt = atlas.points[idx];
      const famIdx = Math.floor(idx / 256);
      const cos = neighbors.gallery_cosines[idx];
      card.hidden = false;
      const rect = wrap.getBoundingClientRect();
      const onLeft = clientX && (clientX - rect.left) < rect.width * 0.52;
      card.style.left = onLeft ? 'auto' : '12px';
      card.style.right = onLeft ? '12px' : 'auto';
      tileBgStyle($('.oc-thumb', card), dataPath, idx);
      $('.oc-dot', card).style.background = FAM_COLORS[famIdx];
      $('.oc-title', card).textContent = `${p.family} · ${p.scene}`;
      $('.oc-meta', card).textContent = `${VIEW_SHORT[Math.floor(idx / 8) % 4]} · seed ${atlas.seeds[idx % 8]} · sample #${idx}`;
      const sub = $('.oc-sub', card);
      sub.className = 'oc-sub' + (pt[2] > 1 ? ' warn' : '');
      sub.textContent = pt[2] === 1
        ? `CLIP #1/64 match · nearest training photo ${cos.toFixed(3)}`
        : `CLIP #${pt[2]}/64 (predicted: ${scenes[pt[3]]}) · lib ${cos.toFixed(3)}`;
    }

    function hitTest(ev) {
      const cvs = $('canvas.pl-main-cvs', cbox);
      if (!cvs) return -1;
      const r = cvs.getBoundingClientRect();
      const m = layoutMetrics(r.width);
      const x = ev.clientX - r.left - m.padL;
      const y = ev.clientY - r.top - m.padT;
      if (x < 0 || y < 0 || x >= m.wallW || y >= m.wallH) return -1;
      const col = clamp(Math.floor(64 * x / m.wallW), 0, 63);
      const row = clamp(Math.floor(32 * y / m.wallH), 0, 31);
      return (Math.floor(col / 8) * 32 + row) * 8 + (col % 8);
    }

    cbox.addEventListener('pointermove', ev => {
      if (ev.pointerType === 'touch') return;
      const idx = hitTest(ev);
      if (idx !== hoveredIdx) {
        hoveredIdx = idx;
        draw();
      }
      updateCard(idx, ev.clientX);
    });
    cbox.addEventListener('pointerleave', () => {
      hoveredIdx = -1;
      card.hidden = true;
      draw();
    });
    cbox.addEventListener('click', ev => {
      const idx = hitTest(ev);
      if (idx >= 0) {
        selectedIdx = idx;
        draw();
        hub.openSample(idx, { scroll: true });
      }
    });

    all('button[data-lens]', ui.actions).forEach(btn => {
      btn.addEventListener('click', () => {
        lens = btn.dataset.lens;
        all('button[data-lens]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        rebuildSubpills();
        draw();
      });
    });

    whenNear(fig, () => {
      loadImage(`${dataPath}/all-samples.webp`).then(img => {
        wallImg = img;
        draw();
      }).catch(() => figureFailed(fig));
    });
    observeWidth(cbox, draw);
    rebuildSubpills();
    draw();

    return {
      mark: idx => { selectedIdx = idx; draw(); },
      setLens: (mode, param) => {
        lens = mode;
        if (mode === 'seed' && param != null) activeSeed = param;
        if (mode === 'camera' && param != null) activeCam = param;
        all('button[data-lens]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lens === lens)));
        rebuildSubpills();
        draw();
      },
    };
  }

  // =========================================================================
  // FIGURE 3: Photographic Light-Table & 3-Way Comparator (#pl-gallery)
  // =========================================================================
  function buildGallery(fig, D, dataPath, hub) {
    const { atlas, neighbors, vd } = D;
    const rows = atlas.prompts;
    const setTile = tileLoader(fig, dataPath);
    const subjects = rows.filter((_, i) => i % 4 === 0);
    const ui = makeShell(fig, [
      ['teal', '#1 CLIP match'],
      ['amber', 'Top-5'],
      ['red', 'Missed (>5)'],
    ], `
      <button type="button" data-mode="seeds" aria-pressed="true">8 Seeds</button>
      <button type="button" data-mode="cameras" aria-pressed="false">4 Cameras</button>
      <button type="button" data-mode="same-seed" aria-pressed="false">Same Seed · 8 Subjects</button>
    `);

    const famStrip = document.createElement('div');
    famStrip.className = 'pl-subpills pills';
    const subStrip = document.createElement('div');
    subStrip.className = 'pl-subpills pills';
    const auxStrip = document.createElement('div');
    auxStrip.className = 'pl-subpills pills';

    const wrap = document.createElement('div');
    wrap.className = 'pl-obs-wrap';
    const shell = document.createElement('div');
    shell.className = 'pl-gal-shell';
    const leftCol = document.createElement('div');
    leftCol.className = 'pl-gal-left';
    const grid = document.createElement('div');
    grid.className = 'pl-gal-grid';
    const subbar = document.createElement('div');
    subbar.className = 'pl-gal-subbar';
    leftCol.append(grid, subbar);
    const insp = document.createElement('div');
    insp.className = 'pl-gal-inspector';
    shell.append(leftCol, insp);
    wrap.appendChild(shell);
    ui.stage.append(famStrip, subStrip, auxStrip, wrap);

    let mode = 'seeds'; // 'seeds' | 'cameras' | 'same-seed'
    let famIdx = 0;
    let subjLocal = 0; // 0..7 within family
    let camIdx = 0; // 0..3
    let seedIdx = 0; // 0..7

    function currentSample() {
      const promptIndex = famIdx * 32 + subjLocal * 4 + camIdx;
      return promptIndex * 8 + seedIdx;
    }

    function renderPills() {
      famStrip.innerHTML = `<span class="pl-sublbl">Family</span>` +
        atlas.families.map((f, i) =>
          `<button type="button" data-f="${i}" aria-pressed="${i === famIdx}"><span class="dot" style="background:${FAM_COLORS[i]}"></span>${esc(f)}</button>`
        ).join('');
      all('button[data-f]', famStrip).forEach(b => {
        b.onclick = () => { famIdx = Number(b.dataset.f); subjLocal = 0; render(true); };
      });

      if (mode === 'same-seed') {
        subStrip.innerHTML = `<span class="pl-sublbl">Shared noise seed</span>` +
          atlas.seeds.map((s, i) =>
            `<button type="button" data-s="${i}" aria-pressed="${i === seedIdx}"><span class="dot" style="background:${SEED_COLORS[i]}"></span>${s}</button>`
          ).join('');
        all('button[data-s]', subStrip).forEach(b => {
          b.onclick = () => { seedIdx = Number(b.dataset.s); render(true); };
        });
      } else {
        subStrip.innerHTML = `<span class="pl-sublbl">Subject</span>` +
          Array.from({ length: 8 }, (_, k) => {
            const sc = (window.zhT || String)(subjects[famIdx * 8 + k].scene).replace(/^an?\s+/i, '');
            const short = sc.length > 26 ? sc.slice(0, 24) + '…' : sc;
            return `<button type="button" data-k="${k}" aria-pressed="${k === subjLocal}">${esc(short)}</button>`;
          }).join('');
        all('button[data-k]', subStrip).forEach(b => {
          b.onclick = () => { subjLocal = Number(b.dataset.k); render(true); };
        });
      }

      if (mode === 'cameras') {
        auxStrip.innerHTML = `<span class="pl-sublbl">Fixed noise seed</span>` +
          atlas.seeds.map((s, i) =>
            `<button type="button" data-s="${i}" aria-pressed="${i === seedIdx}"><span class="dot" style="background:${SEED_COLORS[i]}"></span>${s}</button>`
          ).join('');
        all('button[data-s]', auxStrip).forEach(b => {
          b.onclick = () => { seedIdx = Number(b.dataset.s); render(true); };
        });
      } else {
        auxStrip.innerHTML = `<span class="pl-sublbl">Camera &amp; light</span>` +
          VIEW_SHORT.map((v, i) =>
            `<button type="button" data-c="${i}" aria-pressed="${i === camIdx}"><span class="dot" style="background:${VIEW_COLORS[i]}"></span>${esc(v)}</button>`
          ).join('');
        all('button[data-c]', auxStrip).forEach(b => {
          b.onclick = () => { camIdx = Number(b.dataset.c); render(true); };
        });
      }
    }

    function makeTile(sampleIdx, label, active, onPick) {
      const pt = atlas.points[sampleIdx];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pl-tile-btn';
      btn.setAttribute('aria-pressed', String(active));
      const row = rows[Math.floor(sampleIdx / 8)];
      btn.setAttribute('aria-label', `${row.scene}, ${row.view}, seed ${atlas.seeds[sampleIdx % 8]}`);
      setTile(btn, sampleIdx);
      btn.innerHTML = `<span class="tl-cap"><span class="tl-lbl">${esc(label)}</span><span class="tl-rank ${rankClass(pt[2])}">#${pt[2]}</span></span>`;
      btn.onclick = onPick;
      return btn;
    }

    function render(notify = false) {
      all('button[data-mode]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      renderPills();
      [famStrip, subStrip, auxStrip].forEach(showPressed);

      const sampleIdx = currentSample();
      const promptIdx = Math.floor(sampleIdx / 8);
      const row = rows[promptIdx];
      const pt = atlas.points[sampleIdx];
      const cos = neighbors.gallery_cosines[sampleIdx];
      const twins = vd.galaxy.twins[sampleIdx];

      grid.className = 'pl-gal-grid' + (mode === 'cameras' ? ' cols-2' : '');
      grid.replaceChildren();
      if (mode === 'seeds') {
        atlas.seeds.forEach((s, i) => {
          const idx = promptIdx * 8 + i;
          grid.appendChild(makeTile(idx, `Seed ${s}`, i === seedIdx, () => { seedIdx = i; render(true); }));
        });
        // Companion strip: same seed across all 4 camera instructions!
        subbar.innerHTML = `<div class="pl-gal-subbar-hd"><span>Same Noise (Seed ${atlas.seeds[seedIdx]}) · 4 Camera Instructions</span><span>click to switch camera</span></div><div class="pl-gal-subbar-row"></div>`;
        const sRow = $('.pl-gal-subbar-row', subbar);
        VIEW_SHORT.forEach((v, c) => {
          const idx = (famIdx * 32 + subjLocal * 4 + c) * 8 + seedIdx;
          sRow.appendChild(makeTile(idx, v, c === camIdx, () => { camIdx = c; render(true); }));
        });
      } else if (mode === 'cameras') {
        VIEW_SHORT.forEach((v, c) => {
          const idx = (famIdx * 32 + subjLocal * 4 + c) * 8 + seedIdx;
          grid.appendChild(makeTile(idx, v, c === camIdx, () => { camIdx = c; render(true); }));
        });
        // Companion strip: all 8 seeds for active camera
        subbar.innerHTML = `<div class="pl-gal-subbar-hd"><span>Fixed Prompt · All 8 Noise Seeds</span><span>click to switch seed</span></div><div class="pl-gal-subbar-row seeds-8"></div>`;
        const sRow = $('.pl-gal-subbar-row', subbar);
        atlas.seeds.forEach((s, i) => {
          const idx = promptIdx * 8 + i;
          sRow.appendChild(makeTile(idx, String(s).slice(-2), i === seedIdx, () => { seedIdx = i; render(true); }));
        });
      } else {
        for (let k = 0; k < 8; k++) {
          const idx = (famIdx * 32 + k * 4 + camIdx) * 8 + seedIdx;
          const sc = subjects[famIdx * 8 + k].scene.replace(/^an?\s+/i, '');
          grid.appendChild(makeTile(idx, sc, k === subjLocal, () => { subjLocal = k; render(true); }));
        }
        // Companion strip: same subject across 4 cameras for this shared seed
        const lift = vd.galaxy.seed_stats[seedIdx].lift;
        subbar.innerHTML = `<div class="pl-gal-subbar-hd"><span>Active Subject · 4 Cameras on Seed ${atlas.seeds[seedIdx]}</span><span>shared-seed lift ${lift < 0 ? '−' : '+'}${Math.abs(lift).toFixed(3)} cosine</span></div><div class="pl-gal-subbar-row"></div>`;
        const sRow = $('.pl-gal-subbar-row', subbar);
        VIEW_SHORT.forEach((v, c) => {
          const idx = (famIdx * 32 + subjLocal * 4 + c) * 8 + seedIdx;
          sRow.appendChild(makeTile(idx, v, c === camIdx, () => { camIdx = c; render(true); }));
        });
      }

      const permalink = new URL(location.href);
      permalink.searchParams.set('sample', String(sampleIdx));
      permalink.hash = 'pl-gallery';

      const rankCls = pt[2] === 1 ? 'good' : pt[2] <= 5 ? 'warn' : 'bad';
      const predScene = subjects[pt[3]].scene;
      insp.innerHTML = `
        <div class="pl-gal-hero-img"></div>
        <p class="pl-gal-prompt">${esc(row.prompt)}</p>
        <div class="pl-gal-stats">
          <div class="pl-stat-chip"><span class="sc-k">CLIP Retrieval</span><span class="sc-v ${rankCls}">Rank #${pt[2]} of 64</span></div>
          <div class="pl-stat-chip"><span class="sc-k">Nearest Real Photo</span><span class="sc-v">${cos.toFixed(3)} cos</span></div>
          <div class="pl-stat-chip"><span class="sc-k">Noise Seed</span><span class="sc-v">${atlas.seeds[seedIdx]}</span></div>
          <div class="pl-stat-chip"><span class="sc-k">CLIP Top Choice</span><span class="sc-v" title="${esc(predScene)}">${esc(predScene.replace(/^an?\s+/i, ''))}</span></div>
        </div>
        <div class="pl-twins-wrap">
          <div class="pl-twins-lbl"><span>512-d Cross-Subject Twins</span><span>click to jump</span></div>
          <div class="pl-twins-grid"></div>
        </div>
        <div class="pl-gal-links">
          <button type="button" class="js-locate-galaxy">Fly to in 3D Galaxy →</button>
          <a href="${esc(permalink.href)}">Permalink (#${sampleIdx})</a>
        </div>
      `;
      setTile($('.pl-gal-hero-img', insp), sampleIdx);

      const tGrid = $('.pl-twins-grid', insp);
      twins.forEach(([tIdx, sim1000]) => {
        const tRow = rows[Math.floor(tIdx / 8)];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pl-twin-btn';
        b.title = `${tRow.scene} (seed ${atlas.seeds[tIdx % 8]}, cos ${(sim1000 / 1000).toFixed(3)})`;
        b.innerHTML = `<div class="tw-img"></div><div class="tw-meta"><span class="tw-name">${esc(tRow.scene.replace(/^an?\s+/i, '').split(' ').slice(0, 2).join(' '))}</span><span class="tw-sim">.${String(sim1000).padStart(3, '0')}</span></div>`;
        setTile($('.tw-img', b), tIdx);
        b.onclick = () => hub.openSample(tIdx, { scroll: false });
        tGrid.appendChild(b);
      });

      $('.js-locate-galaxy', insp).onclick = () => hub.flyToGalaxy(sampleIdx);

      ui.out.innerHTML =
        `<span><strong>Sample #${sampleIdx}</strong> · ${esc(row.family)} · ${esc(row.scene)} · <span class="mono">seed ${atlas.seeds[seedIdx]}</span></span>` +
        `<span>${pt[2] === 1 ? '<span class="teal">CLIP #1 match</span>' : `<span class="red">CLIP #${pt[2]}</span> (top: ${esc(predScene)})`} · Nearest training photo <strong>${cos.toFixed(3)}</strong> (real median 0.935)</span>`;

      if (notify) hub.syncSample(sampleIdx);
    }

    all('button[data-mode]', ui.actions).forEach(btn => {
      btn.addEventListener('click', () => {
        mode = btn.dataset.mode;
        render(false);
      });
    });

    function choose(sampleIdx, opts = {}) {
      const idx = clamp(Number(sampleIdx) || 0, 0, 2047);
      const pIdx = Math.floor(idx / 8);
      famIdx = Math.floor(pIdx / 32);
      subjLocal = Math.floor((pIdx % 32) / 4);
      camIdx = pIdx % 4;
      seedIdx = idx % 8;
      if (opts.mode) mode = opts.mode;
      render(false);
    }

    choose(0);
    return { choose, getSample: currentSample };
  }

  // =========================================================================
  // FIGURE 4: Shared-Noise Curtain Wipe & Sobel Edge-Alignment Lab (#pl-noise)
  // =========================================================================
  function buildNoiseLab(fig, D, dataPath, hub) {
    const { atlas } = D;
    const PRESETS = [
      { id: 'sign', label: 'Blue Sign · 20261210', a: 65, b: 129, shortA: 'Bus stop', shortB: 'Laundromat', note: 'Same starting noise (seed 20261210): changing a bus stop into a laundromat preserves the blue invented-lettering panel in the exact same position.' },
      { id: 'frame', label: 'Glass Frame · 20261211', a: 66, b: 130, shortA: 'Bus stop', shortB: 'Laundromat', note: 'Same starting noise (seed 20261211): window mullions stay locked in place while circular washer doors materialize behind the glass.' },
      { id: 'gate', label: 'Departure Gate × Laundromat', a: 1377, b: 129, shortA: 'Departure gate', shortB: 'Laundromat', note: 'Seed 20261210 again: the hardest prompt in the sweep (“a departure gate with empty seats”) inherits the exact storefront facade that fooled CLIP 17 times.' },
      { id: 'street', label: 'Bicycle × Bus Stop · 20261211', a: 2, b: 66, shortA: 'Red bicycle', shortB: 'Bus stop', note: 'Seed 20261211 (cross-subject seed lift +0.030 cosine, third of the eight seeds): architectural verticals echo across two street subjects.' },
    ];

    const ui = makeShell(fig, [
      ['blue', 'Prompt A (left of curtain)'],
      ['amber', 'Prompt B (right of curtain)'],
    ], `
      <button type="button" data-view="curtain" aria-pressed="true">Curtain Wipe</button>
      <button type="button" data-view="edges" aria-pressed="false">Sobel Edge Alignment</button>
      <button type="button" data-view="diff" aria-pressed="false">|Δ Pixel| Heatmap</button>
    `);

    ui.subpills.hidden = false;
    ui.subpills.innerHTML = `<span class="pl-sublbl">Shared-noise pair</span>` +
      PRESETS.map((p, i) =>
        `<button type="button" data-p="${i}" aria-pressed="${i === 0}">${esc(p.label)}</button>`
      ).join('');

    const wrap = document.createElement('div');
    wrap.className = 'pl-obs-wrap';
    const grid = document.createElement('div');
    grid.className = 'pl-noise-grid';

    const curtainWrap = document.createElement('div');
    curtainWrap.className = 'pl-curtain-wrap';
    const mainCvs = document.createElement('canvas');
    mainCvs.width = 512; mainCvs.height = 512;
    mainCvs.setAttribute('role', 'img');
    curtainWrap.appendChild(mainCvs);

    const side = document.createElement('div');
    side.className = 'pl-noise-side';
    const paneA = document.createElement('div');
    paneA.className = 'pl-noise-thumb';
    paneA.innerHTML = `<canvas width="256" height="256" aria-hidden="true"></canvas><span class="lbl-a"></span><small class="meta-a"></small>`;
    const paneB = document.createElement('div');
    paneB.className = 'pl-noise-thumb';
    paneB.innerHTML = `<canvas width="256" height="256" aria-hidden="true"></canvas><span class="lbl-b"></span><small class="meta-b"></small>`;
    side.append(paneA, paneB);

    grid.append(curtainWrap, side);
    wrap.appendChild(grid);
    ui.stage.appendChild(wrap);

    let presetIdx = 0;
    let viewMode = 'curtain'; // 'curtain' | 'edges' | 'diff'
    let split = 0.5;
    let near = false;
    let pixA = null, pixB = null;
    let edgeCorr = 0;

    function extractTilePixels(img, sampleIdx) {
      const off = document.createElement('canvas');
      off.width = 256; off.height = 256;
      const octx = off.getContext('2d');
      const s = sampleIdx % 8;
      octx.drawImage(img, (s % 4) * 256, Math.floor(s / 4) * 256, 256, 256, 0, 0, 256, 256);
      return { canvas: off, data: octx.getImageData(0, 0, 256, 256).data };
    }

    function sobelMagnitude(rgbaArr) {
      const W = 256, H = 256;
      const gray = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) {
        gray[i] = 0.299 * rgbaArr[i * 4] + 0.587 * rgbaArr[i * 4 + 1] + 0.114 * rgbaArr[i * 4 + 2];
      }
      const mag = new Float32Array(W * H);
      for (let y = 1; y < H - 1; y++) {
        for (let x = 1; x < W - 1; x++) {
          const tl = gray[(y - 1) * W + x - 1], tc = gray[(y - 1) * W + x], tr = gray[(y - 1) * W + x + 1];
          const ml = gray[y * W + x - 1], mr = gray[y * W + x + 1];
          const bl = gray[(y + 1) * W + x - 1], bc = gray[(y + 1) * W + x], br = gray[(y + 1) * W + x + 1];
          const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
          const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
          mag[y * W + x] = Math.min(255, Math.hypot(gx, gy) * 0.48);
        }
      }
      return mag;
    }

    function renderText() {
      const p = PRESETS[presetIdx];
      const rowA = atlas.prompts[Math.floor(p.a / 8)];
      const rowB = atlas.prompts[Math.floor(p.b / 8)];
      $('.lbl-a', paneA).textContent = rowA.scene;
      $('.meta-a', paneA).textContent = `Prompt A · seed ${atlas.seeds[p.a % 8]}`;
      $('.lbl-b', paneB).textContent = rowB.scene;
      $('.meta-b', paneB).textContent = `Prompt B · seed ${atlas.seeds[p.b % 8]}`;
      mainCvs.setAttribute('aria-label', `${{
        curtain: 'Curtain comparison', edges: 'Overlaid edge maps', diff: 'Pixel difference map',
      }[viewMode]} of ${rowA.scene} and ${rowB.scene}, generated from the same noise. ${p.note}`);
      const modeInfo = viewMode === 'curtain'
        ? 'Drag across the frame to compare identical-noise geometry'
        : viewMode === 'edges'
          ? `White edges = aligned geometry (Sobel cosine ${edgeCorr.toFixed(3)}) · Cyan = A · Amber = B`
          : 'Dark regions = pixels preserved across prompt change · Bright = rewritten content';
      ui.out.innerHTML = `<span><strong>${esc(p.label)}:</strong> ${esc(p.note)}</span><span>${esc(modeInfo)}</span>`;
    }

    function renderCanvases() {
      if (!pixA || !pixB) return;
      const p = PRESETS[presetIdx];
      $('canvas', paneA).getContext('2d').drawImage(pixA.canvas, 0, 0);
      $('canvas', paneB).getContext('2d').drawImage(pixB.canvas, 0, 0);

      const ctx = mainCvs.getContext('2d');
      ctx.clearRect(0, 0, 512, 512);

      if (viewMode === 'curtain') {
        const sx = Math.round(split * 512);
        ctx.drawImage(pixB.canvas, 0, 0, 512, 512);
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, sx, 512); ctx.clip();
        ctx.drawImage(pixA.canvas, 0, 0, 512, 512);
        ctx.restore();
        // Divider line & handle
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, 512); ctx.stroke();
        ctx.fillStyle = '#0b0f17';
        ctx.beginPath(); ctx.arc(sx, 256, 17, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('‹ ›', sx, 256);
        // Corner pills
        const tag = (txt, x, align, col) => {
          ctx.font = '600 18px Inter, sans-serif';
          const tw = ctx.measureText(txt).width + 22;
          const bx = align === 'left' ? x : x - tw;
          ctx.fillStyle = 'rgba(9,12,18,0.82)';
          ctx.fillRect(bx, 10, tw, 32);
          ctx.fillStyle = col;
          ctx.fillRect(bx, 10, 4, 32);
          ctx.fillStyle = '#f3f6fc';
          ctx.textAlign = 'left';
          ctx.fillText(txt, bx + 13, 27);
        };
        tag(p.shortA, 10, 'left', '#60a5fa');
        tag(p.shortB, 502, 'right', '#fbbf24');
      } else if (viewMode === 'edges') {
        const eA = sobelMagnitude(pixA.data);
        const eB = sobelMagnitude(pixB.data);
        const out = ctx.createImageData(256, 256);
        let dot = 0, na = 0, nb = 0;
        for (let i = 0; i < 65536; i++) {
          const a = eA[i] / 255, b = eB[i] / 255;
          dot += a * b; na += a * a; nb += b * b;
          const ov = Math.min(a, b);
          // Cyan for A, Amber for B, bright white where edges lock together!
          out.data[i * 4] = clamp(Math.round((b * 255 + ov * 190)), 0, 255);
          out.data[i * 4 + 1] = clamp(Math.round((a * 210 + b * 175 + ov * 180)), 0, 255);
          out.data[i * 4 + 2] = clamp(Math.round((a * 255 + ov * 180)), 0, 255);
          out.data[i * 4 + 3] = 255;
        }
        edgeCorr = dot / Math.max(1e-6, Math.sqrt(na * nb));
        const tmp = document.createElement('canvas');
        tmp.width = 256; tmp.height = 256;
        tmp.getContext('2d').putImageData(out, 0, 0);
        ctx.fillStyle = '#090c12';
        ctx.fillRect(0, 0, 512, 512);
        ctx.drawImage(tmp, 0, 0, 512, 512);
      } else {
        const out = ctx.createImageData(256, 256);
        for (let i = 0; i < 65536; i++) {
          const dr = Math.abs(pixA.data[i * 4] - pixB.data[i * 4]);
          const dg = Math.abs(pixA.data[i * 4 + 1] - pixB.data[i * 4 + 1]);
          const db = Math.abs(pixA.data[i * 4 + 2] - pixB.data[i * 4 + 2]);
          const d = (dr + dg + db) / (3 * 255);
          const col = magma(Math.pow(d * 1.45, 0.85));
          const m = col.match(/\d+/g);
          out.data[i * 4] = +m[0]; out.data[i * 4 + 1] = +m[1]; out.data[i * 4 + 2] = +m[2]; out.data[i * 4 + 3] = 255;
        }
        const tmp = document.createElement('canvas');
        tmp.width = 256; tmp.height = 256;
        tmp.getContext('2d').putImageData(out, 0, 0);
        ctx.drawImage(tmp, 0, 0, 512, 512);
      }

      renderText();
    }

    async function loadPreset(i) {
      presetIdx = clamp(i, 0, PRESETS.length - 1);
      all('button[data-p]', ui.subpills).forEach((b, k) => b.setAttribute('aria-pressed', String(k === presetIdx)));
      const p = PRESETS[presetIdx];
      if (!near) { renderText(); return; }
      const [imA, imB] = await Promise.all([
        loadImage(sheetUrl(dataPath, Math.floor(p.a / 8))),
        loadImage(sheetUrl(dataPath, Math.floor(p.b / 8))),
      ]);
      if (p !== PRESETS[presetIdx]) return;
      pixA = extractTilePixels(imA, p.a);
      pixB = extractTilePixels(imB, p.b);
      renderCanvases();
    }

    const show = i => loadPreset(i).catch(() => figureFailed(fig));

    let dragging = false;
    const setSplitFromEv = ev => {
      if (viewMode !== 'curtain') return;
      const r = curtainWrap.getBoundingClientRect();
      split = clamp((ev.clientX - r.left) / r.width, 0.04, 0.96);
      renderCanvases();
    };
    curtainWrap.addEventListener('pointerdown', ev => {
      if (viewMode !== 'curtain') return;
      dragging = true;
      curtainWrap.setPointerCapture(ev.pointerId);
      setSplitFromEv(ev);
    });
    curtainWrap.addEventListener('pointermove', ev => { if (dragging) setSplitFromEv(ev); });
    ['pointerup', 'pointercancel'].forEach(type => curtainWrap.addEventListener(type, () => { dragging = false; }));

    paneA.style.cursor = 'pointer';
    paneB.style.cursor = 'pointer';
    paneA.onclick = () => hub.openSample(PRESETS[presetIdx].a, { scroll: true });
    paneB.onclick = () => hub.openSample(PRESETS[presetIdx].b, { scroll: true });

    all('button[data-view]', ui.actions).forEach(btn => {
      btn.onclick = () => {
        viewMode = btn.dataset.view;
        all('button[data-view]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        curtainWrap.style.cursor = viewMode === 'curtain' ? 'ew-resize' : 'default';
        renderCanvases();
      };
    });
    all('button[data-p]', ui.subpills).forEach(btn => {
      btn.onclick = () => show(Number(btn.dataset.p));
    });

    show(0);
    whenNear(fig, () => { near = true; show(presetIdx); });
    return {
      select: (id, mode) => {
        const idx = PRESETS.findIndex(p => p.id === id);
        if (mode) {
          viewMode = mode;
          all('button[data-view]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === viewMode)));
        }
        show(idx >= 0 ? idx : 0);
      },
    };
  }

  // =========================================================================
  // FIGURE 5: Dataset Crop Viewfinder & Caption Supervision Lab (#pl-data)
  // =========================================================================
  function buildDatasetLab(fig, D) {
    const DS = D.vd.dataset;
    const ui = makeShell(fig, [
      ['blue', `Other stills (${fmtInt(DS.other_count)})`],
      ['amber', `Screenshots (${fmtInt(DS.screenshot_count)})`],
      ['red', 'Cropped-off area'],
    ], `
      <button type="button" data-tab="dist" aria-pressed="true">Crop &amp; Captions</button>
      <button type="button" data-tab="census" aria-pressed="false">Library Census &amp; Cache 43.2×</button>
    `);

    const box = document.createElement('div');
    box.className = 'pl-canvas-box';
    ui.stage.appendChild(box);

    let tab = 'dist';
    let hoverCropBin = 15; // 75–80% (the 4:3 iPhone/Sony peak, median 75%)
    let hoverCapBin = 6;   // 75–80 words (median 77)
    let activePanel = 'crop';

    function draw() {
      const C = theme(fig);
      const w = Math.max(300, Math.round(box.getBoundingClientRect().width || 720));
      const stacked = w < 620;
      const h = tab === 'census' ? (stacked ? 526 : 306) : (stacked ? 510 : 292);
      const { ctx } = setupCanvas(box, h, tab === 'census'
        ? 'Bar charts. Of 25,002 stills, 59.2% are 4:3 and 30.0% are 3:2. The 2.63 GB photo tar became a 113.63 GB feature cache.'
        : 'Two histograms, for screenshots and other stills. A centered square keeps a median 75% of the area, and the median caption is 77 words.');
      ctx.clearRect(0, 0, w, h);

      if (tab === 'census') {
        // Aspect-ratio breakdown + storage amplification bar
        const padL = 16, padR = 16, topY = 22;
        const leftW = stacked ? w - 32 : Math.round((w - 52) * 0.56);
        ctx.font = `600 12px ${C.sans}`;
        ctx.fillStyle = C.fg;
        ctx.textAlign = 'left';
        ctx.fillText('25,002 Active Stills by Native Aspect Ratio', padL, topY);

        const maxCnt = Math.max(...DS.aspect_buckets.map(b => b.count));
        DS.aspect_buckets.forEach((b, i) => {
          const y = topY + 22 + i * 42;
          const bw = ((leftW - 140) * b.count) / maxCnt;
          ctx.font = `500 11px ${C.sans}`;
          ctx.fillStyle = C.fg2;
          ctx.fillText(b.label, padL, y + 8);
          ctx.fillStyle = C.subtle;
          ctx.fillRect(padL, y + 14, leftW - 95, 13);
          ctx.fillStyle = i === 0 ? C.amber : C.blue;
          ctx.fillRect(padL, y + 14, Math.max(3, bw), 13);
          ctx.font = `600 11px ${C.mono}`;
          ctx.fillStyle = C.fg;
          ctx.fillText(`${fmtInt(b.count)} (${b.pct}%)`, padL + Math.max(3, bw) + 7, y + 24);
        });

        // Right: Data footprint & composition facts
        const rx = stacked ? padL : padL + leftW + 24;
        const ry = stacked ? 326 : topY;
        const rw = stacked ? w - 32 : w - rx - padR;
        ctx.font = `600 12px ${C.sans}`;
        ctx.fillStyle = C.fg;
        ctx.fillText(fit(ctx, rw, 'Footprint Amplification: Photo Tar → Frozen Cache', 'Photo Tar → Frozen Cache'), rx, ry);

        const cards = [
          { lbl: 'Prepared 256² Photo Tar', val: '2.63 GB', sub: '110.59 s export · 89 upscaled', frac: 2.63 / 113.63, col: C.blue },
          { lbl: '391 Frozen Cache ZIPs (NF4 MLLM + VAE)', short: '391 Frozen Cache ZIPs', val: '113.63 GB', sub: '43.2× larger · avoids 4 extra encoder passes', frac: 1.0, col: C.teal },
          { lbl: 'Portable Rank-32 LoRA Adapter', val: '151.5 MiB', sub: '79,380,480 BF16 weights · 476 tensors', frac: 0.15882 / 113.63, col: C.amber },
        ];
        cards.forEach((c, i) => {
          const cy = ry + 26 + i * 64;
          ctx.font = `600 11px ${C.sans}`;
          ctx.fillStyle = C.fg;
          ctx.textAlign = 'left';
          ctx.fillText(fit(ctx, rw - 76, c.lbl, c.short || c.lbl), rx, cy);
          ctx.font = `600 11.5px ${C.mono}`;
          ctx.fillStyle = c.col;
          ctx.textAlign = 'right';
          ctx.fillText(c.val, rx + rw, cy);
          ctx.textAlign = 'left';
          ctx.fillStyle = C.subtle;
          ctx.fillRect(rx, cy + 7, rw, 10);
          ctx.fillStyle = c.col;
          ctx.fillRect(rx, cy + 7, Math.max(1.5, rw * c.frac), 10);
          ctx.font = `400 11px ${C.mono}`;
          ctx.fillStyle = C.fg3;
          ctx.fillText(c.sub, rx, cy + 31, rw);
        });

        ui.out.innerHTML =
          `<span><strong>25,002</strong> active stills · <strong>24,068</strong> distinct RGB hashes · <span class="amber">934 duplicate exposures</span> · <span class="red">89 upscaled</span></span>` +
          `<span>GPT-6.1 Terra: <strong>4.78M</strong> in / <strong>2.42M</strong> out tokens · <strong>$18.64</strong> upper bound</span>`;
        return;
      }

      // Dual-panel histogram view + live crop viewfinder inset
      const gap = 28;
      const p1 = stacked
        ? { x: 42, y: 26, w: w - 58, h: 192 }
        : { x: 42, y: 26, w: Math.round((w - 42 - 18 - gap) * 0.52), h: 215 };
      const p2 = stacked
        ? { x: 42, y: 274, w: w - 58, h: 192 }
        : { x: p1.x + p1.w + gap + 22, y: 26, w: w - (p1.x + p1.w + gap + 22) - 16, h: 215 };

      function drawStepHist(panel, edges, sOther, sScr, title, xLabel, hoverBin, p10, p50, p90, isCrop) {
        const rawMax = Math.max(...sOther, ...sScr);
        const maxY = Math.ceil((rawMax * (isCrop ? 1.08 : 1.18)) / 10) * 10;
        const xOf = v => panel.x + ((v - edges[0]) / (edges[edges.length - 1] - edges[0])) * panel.w;
        const yOf = v => panel.y + panel.h - (v / maxY) * panel.h;

        // Gridlines
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1;
        for (let g = 0; g <= 4; g++) {
          const val = (maxY * g) / 4;
          const y = Math.round(yOf(val)) + 0.5;
          ctx.beginPath(); ctx.moveTo(panel.x, y); ctx.lineTo(panel.x + panel.w, y); ctx.stroke();
          ctx.font = `400 11px ${C.mono}`;
          ctx.fillStyle = C.fg3;
          ctx.textAlign = 'right';
          ctx.fillText(`${Math.round(val)}%`, panel.x - 6, y + 3);
        }

        // Hover bin band
        if (hoverBin >= 0 && hoverBin < sOther.length) {
          const bx0 = xOf(edges[hoverBin]);
          const bx1 = xOf(edges[hoverBin + 1]);
          ctx.fillStyle = rgba(C.blue, 0.08);
          ctx.fillRect(bx0, panel.y, bx1 - bx0, panel.h);
        }

        // Middle 80% reference marker (for captions)
        if (!isCrop) {
          ctx.fillStyle = rgba(C.teal, 0.09);
          ctx.fillRect(xOf(p10), panel.y, xOf(p90) - xOf(p10), panel.h);
        }

        // Draw stepped polygons
        const drawSeries = (vals, col, fillAlpha) => {
          ctx.beginPath();
          ctx.moveTo(xOf(edges[0]), yOf(0));
          for (let i = 0; i < vals.length; i++) {
            ctx.lineTo(xOf(edges[i]), yOf(vals[i]));
            ctx.lineTo(xOf(edges[i + 1]), yOf(vals[i]));
          }
          ctx.lineTo(xOf(edges[edges.length - 1]), yOf(0));
          ctx.closePath();
          ctx.fillStyle = rgba(col, fillAlpha);
          ctx.fill();

          ctx.beginPath();
          for (let i = 0; i < vals.length; i++) {
            if (i === 0) ctx.moveTo(xOf(edges[i]), yOf(vals[i]));
            else ctx.lineTo(xOf(edges[i]), yOf(vals[i]));
            ctx.lineTo(xOf(edges[i + 1]), yOf(vals[i]));
          }
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.stroke();
        };
        drawSeries(sOther, C.blue, 0.14);
        drawSeries(sScr, C.amber, 0.14);

        // Median dashed line
        const mx = xOf(p50);
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = C.fg3;
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(mx, panel.y); ctx.lineTo(mx, panel.y + panel.h); ctx.stroke();
        ctx.restore();
        if (!isCrop) {
          const range = `p10–p90: ${p10}–${p90}w`, rx = (xOf(p10) + xOf(p90)) / 2;
          ctx.font = `500 11px ${C.mono}`;
          ctx.textAlign = 'center';
          ctx.save();
          ctx.lineWidth = 4; ctx.strokeStyle = C.bg; ctx.lineJoin = 'round';
          ctx.strokeText(range, rx, panel.y + 11);
          ctx.restore();
          ctx.fillStyle = C.teal;
          ctx.fillText(range, rx, panel.y + 11);
        }

        // X axis ticks
        ctx.strokeStyle = C.line2;
        ctx.beginPath(); ctx.moveTo(panel.x, panel.y + panel.h + 0.5); ctx.lineTo(panel.x + panel.w, panel.y + panel.h + 0.5); ctx.stroke();
        ctx.font = `400 11px ${C.mono}`;
        ctx.fillStyle = C.fg3;
        ctx.textAlign = 'center';
        const step = isCrop ? 4 : 3;
        for (let i = 0; i < edges.length; i += step) {
          const x = xOf(edges[i]);
          ctx.fillText(isCrop ? `${edges[i]}%` : `${edges[i]}`, x, panel.y + panel.h + 14);
        }
        ctx.font = `600 11.4px ${C.sans}`;
        ctx.fillStyle = C.fg;
        ctx.textAlign = 'left';
        ctx.fillText(title, panel.x, panel.y - 10);
        ctx.font = `400 11px ${C.sans}`;
        ctx.fillStyle = C.fg3;
        ctx.textAlign = 'center';
        ctx.fillText(xLabel, panel.x + panel.w / 2, panel.y + panel.h + 30);

        // Live Crop Viewfinder Inset inside Left Panel!
        if (isCrop) {
          // The two crowded bins hold 4:3 frames and 9:19.5 phone screens.
          const ratio = { 75: 3 / 4, 45: 9 / 19.5 }[edges[hoverBin]] || (edges[hoverBin] + edges[hoverBin + 1]) / 200;
          const keptFrac = clamp(ratio, 0.25, 1.0);
          const portrait = edges[hoverBin] === 45;
          const vx = panel.x + 12, vy = panel.y + 10, vw = 104, vh = 78;
          ctx.fillStyle = rgba(C.bg, 0.92);
          ctx.strokeStyle = C.line2;
          ctx.lineWidth = 1;
          ctx.fillRect(vx, vy, vw, vh);
          ctx.strokeRect(vx, vy, vw, vh);

          // Preview frame with its centered square crop
          const maxFrameW = 84, maxFrameH = 44;
          const frameH = portrait ? maxFrameH : Math.min(maxFrameH, maxFrameW * keptFrac);
          const frameW = portrait ? frameH * keptFrac : frameH / keptFrac;
          const fx = vx + (vw - frameW) / 2;
          const fy = vy + 10 + (maxFrameH - frameH) / 2;
          const sq = Math.min(frameW, frameH);
          const sx = fx + (frameW - sq) / 2, sy = fy + (frameH - sq) / 2;

          // Discarded edges in soft crimson
          ctx.fillStyle = rgba(C.red, 0.22);
          ctx.fillRect(fx, fy, frameW, frameH);
          // Kept square in cobalt
          ctx.fillStyle = rgba(C.blue, 0.22);
          ctx.fillRect(sx, sy, sq, sq);
          ctx.strokeStyle = C.blue;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(sx, sy, sq, sq);
          ctx.strokeStyle = C.fg3;
          ctx.lineWidth = 0.8;
          ctx.strokeRect(fx, fy, frameW, frameH);

          ctx.font = `600 11px ${C.mono}`;
          ctx.fillStyle = C.fg;
          ctx.textAlign = 'center';
          ctx.fillText(`Kept ${edges[hoverBin]}–${edges[hoverBin + 1]}%`, vx + vw / 2, vy + vh - 7);
        }
      }

      drawStepHist(p1, DS.crop_edges, DS.crop_other_pct, DS.crop_scr_pct,
        'Area kept by 256² center-square crop', 'Preview area retained (%)', hoverCropBin, DS.crop_p10, DS.crop_p50, DS.crop_p90, true);
      drawStepHist(p2, DS.cap_edges, DS.cap_other_pct, DS.cap_scr_pct,
        'GPT-6.1 Terra caption length', 'Whitespace-separated words', hoverCapBin, DS.cap_p10, DS.cap_p50, DS.cap_p90, false);

      box._panels = { p1, p2 };

      if (activePanel === 'crop') {
        const lo = DS.crop_edges[hoverCropBin], hi = DS.crop_edges[hoverCropBin + 1];
        ui.out.innerHTML =
          `<span><strong>Retained area ${lo}–${hi}%:</strong> <span class="blue">${DS.crop_other_pct[hoverCropBin].toFixed(1)}%</span> of other stills · <span class="amber">${DS.crop_scr_pct[hoverCropBin].toFixed(1)}%</span> of screenshots</span>` +
          `<span>Median kept <strong>75.0%</strong> (4:3) · p10 <strong>60.1%</strong> · Hover left plot to morph viewfinder</span>`;
      } else {
        const lo = DS.cap_edges[hoverCapBin], hi = DS.cap_edges[hoverCapBin + 1];
        ui.out.innerHTML =
          `<span><strong>Caption ${lo}–${hi} words:</strong> <span class="blue">${DS.cap_other_pct[hoverCapBin].toFixed(1)}%</span> of other stills · <span class="amber">${DS.cap_scr_pct[hoverCapBin].toFixed(1)}%</span> of screenshots</span>` +
          `<span>Median <strong>77 words</strong> · Middle 80%: <strong>73–82 words</strong> · 7.19M total tokens</span>`;
      }
    }

    const inspect = ev => {
      if (tab !== 'dist' || !box._panels) return;
      const cvs = $('canvas.pl-main-cvs', box);
      if (!cvs) return;
      const r = cvs.getBoundingClientRect();
      const x = ev.clientX - r.left;
      const y = ev.clientY - r.top;
      const { p1, p2 } = box._panels;
      if (x >= p1.x && x <= p1.x + p1.w && y >= p1.y && y <= p1.y + p1.h) {
        activePanel = 'crop';
        hoverCropBin = clamp(Math.floor(((x - p1.x) / p1.w) * DS.crop_other_pct.length), 0, DS.crop_other_pct.length - 1);
        draw();
      } else if (x >= p2.x && x <= p2.x + p2.w && y >= p2.y && y <= p2.y + p2.h) {
        activePanel = 'cap';
        hoverCapBin = clamp(Math.floor(((x - p2.x) / p2.w) * DS.cap_other_pct.length), 0, DS.cap_other_pct.length - 1);
        draw();
      }
    };
    box.addEventListener('pointermove', inspect);
    box.addEventListener('pointerdown', inspect);

    all('button[data-tab]', ui.actions).forEach(btn => {
      btn.onclick = () => {
        tab = btn.dataset.tab;
        all('button[data-tab]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        draw();
      };
    });

    observeWidth(box, draw);
    draw();
    return {
      setTab: t => { tab = t; all('button[data-tab]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === tab))); draw(); },
      inspectCrop: pct => { tab = 'dist'; activePanel = 'crop'; hoverCropBin = clamp(Math.floor(pct / 5), 0, DS.crop_other_pct.length - 1); draw(); },
    };
  }

  // =========================================================================
  // FIGURE 6: Pipeline & Compute Chronology (#pl-timeline)
  // =========================================================================
  function buildTimeline(fig, D) {
    const TL = D.timeline;
    const ROWS = [
      { key: 'Photos export', label: 'Photos export', hw: 'Local Mac · SQLite + Pillow', detail: '25,002 previews → 2.63 GB tar in 110.59 s', col: '#0155bf' },
      { key: 'Unconditional U-Net', label: 'Unconditional U-Net', hw: 'Colab T4 · 30.9M params', detail: '1,724 steps (55,124 exposures) · ~11.72 CU · stopped to pivot', col: '#ad2111' },
      { key: 'Terra captions', label: 'Terra captions', hw: 'GPT-6.1 Terra API', detail: '25,002 captions · 7.19M tokens · $18.64 upper bound', col: '#8a5700' },
      { key: 'Frozen feature cache', label: 'Frozen feature cache', hw: 'Colab L4 · NF4 MLLM + VAE', detail: 'Session 1: 6,656 · Session 2: 18,346 → 391 ZIPs (113.63 GB)', col: '#087353' },
      { key: 'Ming LoRA training', label: 'Ming LoRA training', hw: 'Colab L4 · BF16 DiT + r=32', detail: '5 epochs · 125,010 steps · 30.61 h · 83.58 CU · 1 Colab restart', col: '#6d52b3' },
    ];

    const spans = ROWS.map(r => ({
      ...r,
      intervals: (TL[r.key] || []).map(([a, b]) => [new Date(a).getTime(), new Date(b).getTime()]),
    }));
    const tMin = new Date('2026-12-08T14:00:00-05:00').getTime();
    const tMax = new Date('2026-12-11T09:30:00-05:00').getTime();

    const ui = makeShell(fig, [
      ['blue', 'Local export'],
      ['red', 'T4 pilot (archived)'],
      ['amber', 'API captions'],
      ['teal', 'L4 feature cache'],
      ['purple', 'L4 LoRA training'],
    ], `
      <button type="button" data-zoom="full" aria-pressed="true">Full 66h Run</button>
      <button type="button" data-zoom="overlap" aria-pressed="false">Caption ∩ Cache Overlap</button>
      <button type="button" data-zoom="restart" aria-pressed="false">Restart Gap (59,411)</button>
    `);

    const box = document.createElement('div');
    box.className = 'pl-canvas-box';
    ui.stage.appendChild(box);

    let zoom = 'full';
    let hoverRow = 4;
    let hoverTime = null;

    function timeWindow() {
      if (zoom === 'overlap') {
        return [new Date('2026-12-09T09:00:00-05:00').getTime(), new Date('2026-12-10T02:00:00-05:00').getTime()];
      }
      if (zoom === 'restart') {
        return [new Date('2026-12-10T14:30:00-05:00').getTime(), new Date('2026-12-10T17:15:00-05:00').getTime()];
      }
      return [tMin, tMax];
    }

    function fmtEST(ms) {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).format(new Date(ms)) + ' EST';
    }

    function fmtDur(ms) {
      const s = Math.round(ms / 1000);
      if (s < 180) return `${(ms / 1000).toFixed(1)} s`;
      const m = Math.floor(s / 60);
      if (m < 120) return `${m} min`;
      return `${(ms / 3600000).toFixed(2)} h`;
    }

    function draw() {
      const C = theme(fig);
      const w = Math.max(300, Math.round(box.getBoundingClientRect().width || 720));
      const narrow = w < 620;
      const h = narrow ? 258 : 246;
      const { ctx } = setupCanvas(box, h, 'Timeline from December 8 to 11: photo export, first T4 experiment, captions, two feature-cache sessions, and two LoRA training sessions either side of a 25.6 minute restart.');
      ctx.clearRect(0, 0, w, h);

      const padL = w < 520 ? 124 : 146, padR = 16, padT = narrow ? 50 : 38, padB = 34;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const [lo, hi] = timeWindow();
      const xOf = ms => padL + ((ms - lo) / (hi - lo)) * plotW;

      // Vertical time gridlines
      const stepHrs = zoom === 'full' ? 12 : zoom === 'overlap' ? 3 : 0.5;
      const stepMs = stepHrs * 3600000;
      const est = 5 * 3600000; // ticks fall on round Eastern hours
      const firstTick = Math.ceil((lo - est) / stepMs) * stepMs + est;
      let tickEnd = -Infinity;
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1;
      for (let t = firstTick; t <= hi; t += stepMs) {
        const x = Math.round(xOf(t)) + 0.5;
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
        ctx.font = `400 11px ${C.mono}`;
        ctx.fillStyle = C.fg3;
        ctx.textAlign = 'center';
        const part = opts => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', ...opts }).format(new Date(t));
        const day = part({ month: 'short', day: 'numeric' });
        const time = part({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
        const lbl = !narrow ? `${day}, ${time}` : time === '00:00' ? day : zoom === 'full' ? '' : time;
        const half = ctx.measureText(lbl).width / 2;
        if (lbl && x - half > tickEnd + 8 && x + half < w) {
          ctx.fillText(lbl, x, padT + plotH + 16);
          tickEnd = x + half;
        }
      }

      // Callouts take the lowest row above the plot that has room.
      const rowEnds = [];
      const callout = (text, left, color) => {
        ctx.font = `600 11px ${C.mono}`;
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        const tw = ctx.measureText(text).width;
        const x = clamp(left(tw), 4, w - 4 - tw);
        let row = 0;
        while (rowEnds[row] && rowEnds[row].some(([a, b]) => x < b + 10 && x + tw + 10 > a)) row++;
        (rowEnds[row] = rowEnds[row] || []).push([x, x + tw]);
        ctx.fillText(text, x, padT - 7 - row * 14);
      };

      // Callout bands
      const capEnd = spans[2].intervals[0][1];
      const cacheStart = spans[3].intervals[0][0];
      const cacheEnd = spans[3].intervals[1][1];
      const trainStart = spans[4].intervals[0][0];
      const restartLo = spans[4].intervals[0][1];
      const restartHi = spans[4].intervals[1][0];

      // Overlap band
      if (capEnd > lo && cacheStart < hi) {
        const ox0 = Math.max(padL, xOf(cacheStart)), ox1 = Math.min(padL + plotW, xOf(capEnd));
        if (ox1 > ox0) {
          ctx.fillStyle = rgba(C.teal, 0.13);
          ctx.fillRect(ox0, padT, ox1 - ox0, plotH);
          callout('27m overlap', tw => (ox0 + ox1 - tw) / 2, C.teal);
        }
      }
      // 24s handoff marker
      if (trainStart >= lo && trainStart <= hi) {
        const hx = xOf(trainStart);
        ctx.save();
        ctx.setLineDash([2.5, 2.5]);
        ctx.strokeStyle = C.purple;
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(hx, padT); ctx.lineTo(hx, padT + plotH); ctx.stroke();
        ctx.restore();
        callout('24s handoff', tw => hx - 4 - tw, C.purple);
      }
      // Restart gap marker
      if (restartHi > lo && restartLo < hi) {
        const rx0 = Math.max(padL, xOf(restartLo)), rx1 = Math.min(padL + plotW, xOf(restartHi));
        ctx.fillStyle = rgba(C.amber, 0.16);
        ctx.fillRect(rx0, padT, Math.max(2, rx1 - rx0), plotH);
        callout('Colab restart (25.6m)', tw => (zoom === 'restart' ? (rx0 + rx1 - tw) / 2 : rx1 + 4), C.amber);
      }

      // Swimlanes
      const rowH = plotH / spans.length;
      spans.forEach((s, i) => {
        const cy = padT + (i + 0.5) * rowH;
        if (i === hoverRow) {
          ctx.fillStyle = rgba(C.fg, 0.035);
          ctx.fillRect(0, padT + i * rowH, w, rowH);
        }
        ctx.font = `${i === hoverRow ? 600 : 500} ${w < 520 ? 11 : 11.4}px ${C.sans}`;
        ctx.fillStyle = i === hoverRow ? C.fg : C.fg2;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(s.label, padL - 10, cy);

        s.intervals.forEach(([a, b]) => {
          if (b < lo || a > hi) return;
          const x0 = Math.max(padL, xOf(a));
          const x1 = Math.min(padL + plotW, xOf(b));
          const bw = Math.max(5, x1 - x0);
          ctx.fillStyle = s.col;
          ctx.beginPath();
          ctx.roundRect(x0, cy - 7, bw, 14, 4);
          ctx.fill();
          ctx.fillStyle = C.bg;
          ctx.beginPath(); ctx.arc(x0 + 2.5, cy, 2, 0, Math.PI * 2); ctx.fill();
          if (bw > 10) {
            ctx.beginPath(); ctx.arc(x0 + bw - 2.5, cy, 2, 0, Math.PI * 2); ctx.fill();
          }
        });
      });

      box._plot = { padL, padT, plotW, plotH };
      if (hoverTime != null && hoverTime >= lo && hoverTime <= hi) {
        const cx = xOf(hoverTime);
        ctx.strokeStyle = rgba(C.fg, 0.4);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx, padT); ctx.lineTo(cx, padT + plotH); ctx.stroke();
      }

      const active = spans[hoverRow];
      const totMs = active.intervals.reduce((acc, [a, b]) => acc + (b - a), 0);
      ui.out.innerHTML =
        `<span><strong>${esc(active.label)}</strong> (${esc(active.hw)}) · Active span <strong>${fmtDur(totMs)}</strong> · ${esc(active.detail)}</span>` +
        `<span>${hoverTime ? fmtEST(hoverTime) : `${fmtEST(active.intervals[0][0])} → ${fmtEST(active.intervals[active.intervals.length - 1][1])}`}</span>`;
    }

    const inspect = ev => {
      const cvs = $('canvas.pl-main-cvs', box);
      if (!cvs) return;
      const r = cvs.getBoundingClientRect();
      const x = ev.clientX - r.left;
      const y = ev.clientY - r.top;
      const { padL, padT, plotW, plotH } = box._plot;
      const row = clamp(Math.floor(((y - padT) / plotH) * spans.length), 0, spans.length - 1);
      const [lo, hi] = timeWindow();
      hoverRow = row;
      hoverTime = x >= padL ? lerp(lo, hi, clamp((x - padL) / plotW, 0, 1)) : null;
      draw();
    };
    box.addEventListener('pointermove', inspect);
    box.addEventListener('pointerdown', inspect);
    box.addEventListener('pointerleave', () => { hoverTime = null; draw(); });

    // The line below the plot follows: the cache for the overlap, the training for the restart and the whole run.
    function zoomTo(z) {
      zoom = z;
      hoverRow = z === 'overlap' ? 3 : 4;
      hoverTime = null;
      all('button[data-zoom]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.zoom === zoom)));
      draw();
    }
    all('button[data-zoom]', ui.actions).forEach(btn => {
      btn.onclick = () => {
        zoomTo(btn.dataset.zoom);
      };
    });

    observeWidth(box, draw);
    draw();
    return {
      setZoom: zoomTo,
    };
  }

  window.PhotoLoraCore = {
    FAM_COLORS, SEED_COLORS, VIEW_SHORT, VIEW_COLORS,
    $, all, clamp, lerp, esc, fmtInt, reducedMotion,
    theme, rgba, mixHex, viridis, magma, fit, setupCanvas, observeWidth, whenNear, figureFailed, tileLoader, showPressed,
    makeShell, loadImage, sheetUrl, tileBgStyle, wallCoords, rankClass,
    buildHero, buildWall, buildGallery, buildNoiseLab, buildDatasetLab, buildTimeline,
  };
})();
