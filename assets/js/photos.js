/* Eight bespoke interactive visualizations for "Reading my own Apple Photos library".
   Zero third-party dependencies — vanilla SVG, High-DPI Canvas, marching-squares KDE
   contours, squarified morphing treemap, Bartosz-style optical bench, Manovich Phototrails
   polar wheel, 365-day solar analemma starfield, 25,515-photo CLIP ViT-B/32 embedding atlas,
   and two draggable 3D Canvas sculptures. */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const zhT = window.zhT || String; // Chinese pages set window.zhT
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const GEAR_NAMES = ['iPhone', 'Sony Mirrorless', 'Canon / Nikon DSLR', 'DJI / Hasselblad Drone', 'Screenshot', 'Saved / Other'];
  const CLUSTER_PAL = [
    '#e08e45', '#6b8ce6', '#3caea3', '#8c99ad', '#d96b43', '#e5b84b', '#6cb874',
    '#e35d5d', '#4fd1c5', '#c87cf0', '#5aa7e8', '#c988a8', '#e69d73', '#82c46c',
  ];

  /* Unified 2019 → 2026 perceptual temporal color ramp (Indigo → Cyan → Emerald → Gold → Coral → Rose) */
  const TIME_STOPS = [
    [124, 110, 255], // 2019 Electric Indigo
    [56, 152, 255],  // 2020 Cobalt Sky
    [34, 211, 238],  // 2021 Glacial Cyan
    [52, 211, 153],  // 2022 Emerald Mint
    [200, 230, 74],  // 2023 Chartreuse Lime
    [251, 191, 36],  // 2024 Sunburst Gold
    [251, 113, 56],  // 2025 Tangerine Coral
    [255, 77, 141],  // 2026 Luminous Rose
  ];
  const TIME_DAY_MIN = 365;   // 2019-01-01 (days since 2018-01-01)
  const TIME_DAY_MAX = 3286;  // 2026-12-31
  const TIME_LUT = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const u = (i / 255) * (TIME_STOPS.length - 1);
    const k = Math.min(TIME_STOPS.length - 2, Math.floor(u));
    const f = u - k;
    TIME_LUT[i * 3] = Math.round(TIME_STOPS[k][0] + (TIME_STOPS[k + 1][0] - TIME_STOPS[k][0]) * f);
    TIME_LUT[i * 3 + 1] = Math.round(TIME_STOPS[k][1] + (TIME_STOPS[k + 1][1] - TIME_STOPS[k][1]) * f);
    TIME_LUT[i * 3 + 2] = Math.round(TIME_STOPS[k][2] + (TIME_STOPS[k + 1][2] - TIME_STOPS[k][2]) * f);
  }
  const dayToTimeFrac = d => Math.max(0, Math.min(1, (d - TIME_DAY_MIN) / (TIME_DAY_MAX - TIME_DAY_MIN)));
  function timeColorRGB(t) {
    const idx = Math.max(0, Math.min(255, Math.round(t * 255))) * 3;
    return [TIME_LUT[idx], TIME_LUT[idx + 1], TIME_LUT[idx + 2]];
  }
  function timeColorHex(t) {
    const [r, g, b] = timeColorRGB(t);
    return `rgb(${r},${g},${b})`;
  }
  function yearColorHex(yr) {
    const k = Math.max(0, Math.min(TIME_STOPS.length - 1, yr - 2019));
    return `rgb(${TIME_STOPS[k][0]},${TIME_STOPS[k][1]},${TIME_STOPS[k][2]})`;
  }
  function fmtMonth2018(day) {
    const dt = new Date(Date.UTC(2018, 0, 1 + day));
    return `${MONTHS[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
  }
  const mercX = lon => (lon + 180) / 360;
  const mercY = lat => {
    const c = Math.max(-82, Math.min(82, lat)) * Math.PI / 180;
    return 0.5 - Math.log(Math.tan(Math.PI / 4 + c * 0.5)) / (2 * Math.PI);
  };
  const invMercY = my => (Math.atan(Math.sinh(Math.PI * (1 - 2 * my))) * 180) / Math.PI;
  const ll2xyz = (lat, lon, R = 1.0) => {
    const ph = lat * Math.PI / 180, la = lon * Math.PI / 180, cp = Math.cos(ph);
    return [R * cp * Math.sin(la), R * Math.sin(ph), R * cp * Math.cos(la)];
  };

  function decodeWorldGeo(raw) {
    if (!raw) return null;
    const sc = raw.scale || 20;
    const decodePath = arr => {
      const m = arr.length >> 1;
      const merc = new Float32Array(m * 2);
      const xyz = new Float32Array(m * 3);
      let x = 0, y = 0;
      let minX = 1, minY = 1, maxX = 0, maxY = 0;
      for (let i = 0; i < m; i++) {
        x += arr[i * 2];
        y += arr[i * 2 + 1];
        const lon = x / sc, lat = y / sc;
        const mx = mercX(lon), my = mercY(lat);
        merc[i * 2] = mx; merc[i * 2 + 1] = my;
        if (mx < minX) minX = mx;
        if (mx > maxX) maxX = mx;
        if (my < minY) minY = my;
        if (my > maxY) maxY = my;
        const ph = lat * Math.PI / 180, la = lon * Math.PI / 180, cp = Math.cos(ph);
        xyz[i * 3] = cp * Math.sin(la);
        xyz[i * 3 + 1] = Math.sin(ph);
        xyz[i * 3 + 2] = cp * Math.cos(la);
      }
      return { n: m, merc, xyz, bbox: [minX, minY, maxX, maxY] };
    };
    const usStates = {};
    if (raw.us_states) {
      for (const [st, rings] of Object.entries(raw.us_states)) {
        usStates[st] = rings.map(decodePath);
      }
    }
    return {
      land: (raw.land || []).map(decodePath),
      visited: (raw.visited || []).map(decodePath),
      borders: (raw.borders || []).map(decodePath),
      usBorders: (raw.us_borders || []).map(decodePath),
      usStates,
    };
  }
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TOUCH = !!(window.matchMedia && window.matchMedia('(hover: none)').matches);
  const TAP = TOUCH ? 'Tap' : 'Click';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const fmtInt = v => Math.round(Number(v)).toLocaleString('en-US');
  const fmtGB = v => `${Number(v).toFixed(v >= 100 ? 1 : 2)} GB`;
  const fmtYM = ym => { const [y, m] = ym.split('-'); return `${MONTHS[+m - 1]} ${y}`; };
  const fmtHr = h => h === 0 ? '12 am' : h < 12 ? `${h} am` : h === 12 ? 'noon' : `${h - 12} pm`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function el(tag, attrs, text) {
    const n = document.createElementNS(NS, tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) n.setAttribute(k, String(v));
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function stageW(node) {
    const r = node.getBoundingClientRect();
    return Math.max(280, Math.round(r.width || node.clientWidth || 720));
  }
  function observeWidth(node, fn) {
    let last = stageW(node); // every caller draws once itself
    if (typeof ResizeObserver === 'undefined') return;
    new ResizeObserver(() => {
      const w = stageW(node);
      if (Math.abs(w - last) >= 4) { last = w; fn(); }
    }).observe(node);
  }
  // Two-finger pinch and pan. One finger stays with the page's own vertical scroll (touch-action: pan-y).
  function addPinch(node, onPinch) {
    const pts = new Map();
    let last = null, used = false;
    const two = () => {
      const [a, b] = [...pts.values()];
      return { d: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
    };
    const stop = e => { if (e.touches.length >= 2 && e.cancelable) e.preventDefault(); };
    node.addEventListener('touchstart', stop, { passive: false });
    node.addEventListener('touchmove', stop, { passive: false });
    node.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch') { used = false; return; }
      if (!pts.size) used = false;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { last = two(); used = true; }
    }, true);
    node.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size !== 2) return;
      const n = two();
      onPinch(n.d / last.d, n.x - last.x, n.y - last.y, n.x, n.y);
      last = n;
    }, true);
    const end = e => { pts.delete(e.pointerId); if (pts.size === 2) last = two(); };
    ['pointerup', 'pointercancel'].forEach(t => node.addEventListener(t, end, true));
    // True from the second finger down until the next gesture, so no drag or tap follows a pinch.
    return () => used;
  }
  // The first of several wordings that fits the width.
  function fitText(ctx, maxW, ...texts) {
    return texts.find(t => ctx.measureText(t).width <= maxW) || texts[texts.length - 1];
  }
  function labelCanvas(canvas, text) {
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', text);
  }
  const announcers = new Map();
  function readTheme(fig) {
    const cs = getComputedStyle(fig);
    const root = getComputedStyle(document.documentElement);
    const get = (k, fb) => (cs.getPropertyValue(k) || root.getPropertyValue(k) || fb).trim();
    return {
      bg: get('--bg', '#fbfaf7'),
      fg: get('--fg', '#181817'),
      fg2: get('--fg-2', '#55544e'),
      fg3: get('--fg-3', '#85837c'),
      line: get('--line', 'rgba(24,24,23,0.11)'),
      line2: get('--line-2', 'rgba(24,24,23,0.20)'),
      blue: get('--p-blue', '#1b59c8'),
      teal: get('--p-teal', '#1d6f63'),
      amber: get('--p-amber', '#8a5700'),
      red: get('--p-red', '#b53a2d'),
      slate: get('--p-slate', '#646a73'),
      sans: get('--sans', 'system-ui, -apple-system, sans-serif'),
      mono: get('--mono', 'ui-monospace, SFMono-Regular, monospace'),
    };
  }
  function rgba(hexOrRgb, a) {
    const s = hexOrRgb.trim();
    if (s.startsWith('#')) {
      const n = s.length === 4
        ? [parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16), parseInt(s[3] + s[3], 16)]
        : [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
      return `rgba(${n[0]},${n[1]},${n[2]},${a})`;
    }
    const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    return m ? `rgba(${m[1]},${m[2]},${m[3]},${a})` : s;
  }
  function swatchesHtml(pal) {
    if (!pal || !pal.length) return '';
    return `<span class="ph-swatches">${pal.map(c => `<i style="background:${esc(c)}" title="${esc(c)}"></i>`).join('')}</span>`;
  }
  function makeShell(fig, legendItems, actions) {
    const body = fig.querySelector('.ph-body') || fig.insertBefore(h('div', 'ph-body'), fig.firstChild);
    body.innerHTML = '';
    const head = h('div', 'ph-head');
    const legend = h('div', 'ph-legend');
    legendItems.forEach(([cls, label]) => {
      const sp = h('span', cls);
      sp.appendChild(h('i'));
      sp.appendChild(document.createTextNode(label));
      legend.appendChild(sp);
    });
    head.appendChild(legend);
    const actWrap = h('div', 'ph-actions');
    const btns = {};
    (actions || []).forEach(a => {
      const b = h('button', a.cls || '', a.label);
      b.type = 'button';
      if (a.pressed !== undefined) b.setAttribute('aria-pressed', String(!!a.pressed));
      b.addEventListener('click', () => a.onClick(b));
      actWrap.appendChild(b);
      btns[a.id] = b;
    });
    head.appendChild(actWrap);
    const sub = h('div', 'ph-subpills');
    sub.hidden = true;
    const stage = h('div', 'ph-stage');
    const extra = h('div');
    const readout = h('div', 'ph-readout');
    const live = h('p', 'visually-hidden');
    live.setAttribute('role', 'status');
    body.append(head, sub, stage, extra, readout, live);
    // Spoken after a press or a picked item, never while hovering, dragging or animating.
    let liveTimer = 0;
    const announce = () => {
      clearTimeout(liveTimer);
      liveTimer = setTimeout(() => {
        const card = [...stage.querySelectorAll('.oc-info, .mc-info')].find(n => n.offsetParent);
        const txt = [card, readout].filter(Boolean).map(n => n.innerText.replace(/\s+/g, ' ').trim()).join(window.zhT ? '。' : '. ');
        if (txt !== live.textContent) live.textContent = txt;
      }, 600);
    };
    body.addEventListener('click', announce);
    announcers.set(fig, announce);
    return { body, head, legend, actions: actWrap, btns, sub, stage, extra, readout };
  }

  /* =========================================================================
     Binary Atlas V4 Decoder (34 bytes x 25,515 Morton-ordered photos -> ~3 ms)
     + Binary Geo Decoder (14 bytes x 17,151 GPS assets -> ~1 ms)
     ========================================================================= */
  function parseAtlasBin(buf, gridCols = 200, gridRows = 128, clipRange = [-0.12, 0.14]) {
    const REC = 34;
    const n = Math.floor(buf.byteLength / REC);
    const dv = new DataView(buf);
    const x = new Float32Array(n);
    const y = new Float32Array(n);
    const gx = new Float32Array(n);
    const gy = new Float32Array(n);
    const chrono = new Uint16Array(n);
    const chronoOrder = new Uint32Array(n);
    const gridLookup = new Int32Array(gridCols * gridRows).fill(-1);
    const r = new Uint8Array(n);
    const g = new Uint8Array(n);
    const b = new Uint8Array(n);
    const hue = new Uint8Array(n);
    const sat = new Uint8Array(n);
    const lum = new Uint8Array(n);
    const cluster = new Uint8Array(n);
    const gear = new Uint8Array(n);
    const aes = new Uint8Array(n);
    const year = new Uint16Array(n);
    const flags = new Uint8Array(n);
    const doy = new Uint16Array(n);
    const hr = new Uint8Array(n);
    const drift = new Uint8Array(n);
    const astro = new Uint8Array(n);
    const probes = new Uint8Array(n * 8);
    const lensId = new Uint8Array(n);
    const hubId = new Uint8Array(n);
    const fl = new Uint8Array(n);
    const ap10 = new Uint8Array(n);
    const shU8 = new Uint8Array(n);
    const isoU8 = new Uint8Array(n);
    const cur = new Uint8Array(n);
    const ico = new Uint8Array(n);
    const clipAes = new Uint8Array(n);
    const solar = new Uint8Array(n);
    const exFlags = new Uint8Array(n);

    for (let i = 0; i < n; i++) {
      const o = i * REC;
      x[i] = dv.getUint16(o, true) / 65535;
      y[i] = dv.getUint16(o + 2, true) / 65535;
      const gc = dv.getUint8(o + 4);
      const gr = dv.getUint8(o + 5);
      gx[i] = (gc + 0.5) / gridCols;
      gy[i] = (gr + 0.5) / gridRows;
      if (gc < gridCols && gr < gridRows) gridLookup[gr * gridCols + gc] = i;
      const ch = dv.getUint16(o + 6, true);
      chrono[i] = ch;
      if (ch < n) chronoOrder[ch] = i;
      r[i] = dv.getUint8(o + 8);
      g[i] = dv.getUint8(o + 9);
      b[i] = dv.getUint8(o + 10);
      hue[i] = dv.getUint8(o + 11);
      sat[i] = dv.getUint8(o + 12);
      lum[i] = dv.getUint8(o + 13);
      const cg = dv.getUint8(o + 14);
      cluster[i] = (cg >> 4) & 0x0F;
      gear[i] = cg & 0x0F;
      aes[i] = dv.getUint8(o + 15);
      const flb = dv.getUint8(o + 16);
      year[i] = 2018 + (flb & 0x0F);
      flags[i] = flb >> 4;
      const dh = dv.getUint16(o + 17, true);
      doy[i] = dh & 0x1FF;
      hr[i] = (dh >> 9) & 0x1F;
      drift[i] = (dh >> 14) & 1;
      astro[i] = (dh >> 15) & 1;
      const p01 = dv.getUint8(o + 19);
      const p23 = dv.getUint8(o + 20);
      const p45 = dv.getUint8(o + 21);
      const p67 = dv.getUint8(o + 22);
      const po = i * 8;
      probes[po] = (p01 >> 4) & 0xF;
      probes[po + 1] = p01 & 0xF;
      probes[po + 2] = (p23 >> 4) & 0xF;
      probes[po + 3] = p23 & 0xF;
      probes[po + 4] = (p45 >> 4) & 0xF;
      probes[po + 5] = p45 & 0xF;
      probes[po + 6] = (p67 >> 4) & 0xF;
      probes[po + 7] = p67 & 0xF;
      lensId[i] = dv.getUint8(o + 23);
      hubId[i] = dv.getUint8(o + 24);
      fl[i] = dv.getUint8(o + 25);
      ap10[i] = dv.getUint8(o + 26);
      shU8[i] = dv.getUint8(o + 27);
      isoU8[i] = dv.getUint8(o + 28);
      cur[i] = dv.getUint8(o + 29);
      ico[i] = dv.getUint8(o + 30);
      clipAes[i] = dv.getUint8(o + 31);
      solar[i] = dv.getUint8(o + 32);
      exFlags[i] = dv.getUint8(o + 33);
    }
    return {
      n, gridCols, gridRows, gridLookup, clipRange, x, y, gx, gy, chrono, chronoOrder,
      r, g, b, hue, sat, lum, cluster, gear, aes, year, flags, doy, hr, drift, astro, probes,
      lensId, hubId, fl, ap10, shU8, isoU8, cur, ico, clipAes, solar, exFlags,
    };
  }

  function parseGeoBin(buf) {
    const REC = 14;
    const n = Math.floor(buf.byteLength / REC);
    const dv = new DataView(buf);
    const lat = new Float32Array(n);
    const lon = new Float32Array(n);
    const mx = new Float32Array(n);
    const my = new Float32Array(n);
    const ux = new Float32Array(n);
    const uy = new Float32Array(n);
    const uz = new Float32Array(n);
    const r = new Uint8Array(n);
    const g = new Uint8Array(n);
    const b = new Uint8Array(n);
    const aes = new Uint8Array(n);
    const kind = new Uint8Array(n);
    const year = new Uint16Array(n);
    const gear = new Uint8Array(n);
    const photoIdx = new Uint16Array(n);
    const day = new Uint16Array(n);
    const hubId = new Uint8Array(n);
    const timeFrac = new Float32Array(n);
    const tR = new Uint8Array(n);
    const tG = new Uint8Array(n);
    const tB = new Uint8Array(n);
    const tBucket = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const o = i * REC;
      const la = (dv.getInt16(o, true) / 32767) * 90;
      const lo = (dv.getInt16(o + 2, true) / 32767) * 180;
      lat[i] = la; lon[i] = lo;
      // The file holds only 0.25 degree cell centres; spread the dots inside their cell.
      const dLa = la + ((Math.imul(i + 1, 2654435761) >>> 0) / 4294967296 - 0.5) * 0.25;
      const dLo = lo + ((Math.imul(i + 1, 1597334677) >>> 0) / 4294967296 - 0.5) * 0.25;
      mx[i] = mercX(dLo);
      my[i] = mercY(dLa);
      const ph = dLa * Math.PI / 180, lrad = dLo * Math.PI / 180, cp = Math.cos(ph);
      ux[i] = cp * Math.sin(lrad);
      uy[i] = Math.sin(ph);
      uz[i] = cp * Math.cos(lrad);
      r[i] = dv.getUint8(o + 4);
      g[i] = dv.getUint8(o + 5);
      b[i] = dv.getUint8(o + 6);
      aes[i] = dv.getUint8(o + 7);
      const m = dv.getUint8(o + 8);
      kind[i] = (m >> 7) & 1;
      year[i] = 2018 + ((m >> 3) & 0xF);
      gear[i] = m & 0x7;
      photoIdx[i] = dv.getUint16(o + 9, true);
      const d = dv.getUint16(o + 11, true);
      day[i] = d;
      hubId[i] = dv.getUint8(o + 13);
      const tf = dayToTimeFrac(d);
      timeFrac[i] = tf;
      const li = Math.round(tf * 255) * 3;
      tR[i] = TIME_LUT[li];
      tG[i] = TIME_LUT[li + 1];
      tB[i] = TIME_LUT[li + 2];
      tBucket[i] = Math.min(15, Math.floor(tf * 16));
    }
    // Chronological draw order (oldest -> newest so recent journeys paint cleanly on top)
    const dayOrder = new Uint32Array(n);
    for (let i = 0; i < n; i++) dayOrder[i] = i;
    dayOrder.sort((a, b) => day[a] - day[b]);
    return {
      n, lat, lon, mx, my, ux, uy, uz, r, g, b, aes, kind, year, gear, photoIdx,
      day, hubId, timeFrac, tR, tG, tB, tBucket, dayOrder,
    };
  }

  function parseLatentBin(buf, nExpected) {
    const REC = 12;
    const n = Math.min(nExpected, Math.floor(buf.byteLength / REC));
    const dv = new DataView(buf);
    const z3 = new Float32Array(nExpected).fill(0.5);
    const nn = new Uint16Array(nExpected * 4);
    const nnSim = new Uint8Array(nExpected * 4);
    for (let i = 0; i < n; i++) {
      const o = i * REC;
      z3[i] = dv.getUint16(o, true) / 65535;
      const k = i * 4;
      nn[k] = dv.getUint16(o + 2, true);
      nn[k + 1] = dv.getUint16(o + 4, true);
      nn[k + 2] = dv.getUint16(o + 6, true);
      nn[k + 3] = dv.getUint16(o + 8, true);
      const s01 = dv.getUint8(o + 10);
      const s23 = dv.getUint8(o + 11);
      nnSim[k] = (s01 >> 4) & 0xF;
      nnSim[k + 1] = s01 & 0xF;
      nnSim[k + 2] = (s23 >> 4) & 0xF;
      nnSim[k + 3] = s23 & 0xF;
    }
    return { z3, nn, nnSim };
  }

  function decodeLog2Shut(u8) { return u8 === 0 ? NaN : ((u8 - 1) / 254) * 18.0 - 13.0; }
  function decodeLog2Iso(u8) { return u8 === 0 ? NaN : ((u8 - 1) / 254) * 11.5 + 4.5; }
  function decodeSolarDeg(u8) { return u8 === 0 ? NaN : ((u8 - 1) / 254) * 165.0 - 75.0; }

  function fmtExifExposure(BIN, idx) {
    const parts = [];
    if (BIN.fl[idx] > 0) parts.push(`${BIN.fl[idx]}mm`);
    if (BIN.ap10[idx] > 0) parts.push(`f/${(BIN.ap10[idx] / 10).toFixed(BIN.ap10[idx] < 40 ? 1 : 0)}`);
    if (BIN.shU8[idx] > 0) {
      const s = Math.pow(2, decodeLog2Shut(BIN.shU8[idx]));
      parts.push(s >= 1 ? `${s >= 10 ? Math.round(s) : s.toFixed(1)}s` : `1/${Math.max(1, Math.round(1 / s))}s`);
    }
    if (BIN.isoU8[idx] > 0) parts.push(`ISO ${Math.round(Math.pow(2, decodeLog2Iso(BIN.isoU8[idx])))}`);
    return parts.join(' · ');
  }

  /* =========================================================================
     Shared Real-Photo Thumbnail Bus & Compact Instrument Controls
     ========================================================================= */
  const thumbListeners = [];
  let thumbNotifyRaf = 0;
  function onThumbReady(fn) { thumbListeners.push(fn); }
  function notifyThumbReady() {
    if (thumbNotifyRaf) return;
    thumbNotifyRaf = requestAnimationFrame(() => {
      thumbNotifyRaf = 0;
      for (let i = 0; i < thumbListeners.length; i++) {
        try { thumbListeners[i](); } catch (_) {}
      }
    });
  }

  function makeSegmented(items, initialId, onChange, ariaLabel) {
    const bar = h('div', 'ph-layout-bar');
    bar.setAttribute('role', 'group');
    if (ariaLabel) bar.setAttribute('aria-label', ariaLabel);
    const btns = {};
    items.forEach(([id, label]) => {
      const b = h('button', '', label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(id === initialId));
      b.addEventListener('click', () => onChange(id));
      bar.appendChild(b);
      btns[id] = b;
    });
    return {
      el: bar,
      btns,
      set(activeId) {
        Object.entries(btns).forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === String(activeId))));
      },
    };
  }

  function makeInlineDots(items) {
    const wrap = h('span', 'ph-inline-dots');
    items.forEach(([cls, txt]) => {
      const sp = h('span', cls);
      sp.append(h('i'), document.createTextNode(txt));
      wrap.appendChild(sp);
    });
    return wrap;
  }

  function createMiniCard(posCls = '') {
    const card = h('div', `ph-mini-card${posCls ? ' ' + posCls : ''}`);
    card.hidden = true;
    const cv = document.createElement('canvas');
    cv.width = 96; cv.height = 96;
    cv.setAttribute('aria-hidden', 'true');
    const info = h('div', 'mc-info');
    card.append(cv, info);
    let lastIdx = -1;
    function paintThumb(idx) {
      if (idx >= 0 && window.__phThumb) window.__phThumb.draw(cv.getContext('2d'), idx, 96);
    }
    onThumbReady(() => { if (!card.hidden && lastIdx >= 0) paintThumb(lastIdx); });
    return {
      el: card,
      show(BIN, D, idx, topTxt, metaTxt, subTxt, dotCol) {
        lastIdx = idx;
        paintThumb(idx);
        const dot = dotCol || (idx >= 0 ? `rgb(${BIN.r[idx]},${BIN.g[idx]},${BIN.b[idx]})` : '#60a5fa');
        info.innerHTML =
          `<div class="mc-top"><span class="mc-dot" style="background:${dot}"></span><span>${esc(topTxt)}</span></div>` +
          `<div class="mc-meta">${esc(metaTxt)}</div>` +
          `<div class="mc-sub">${esc(subTxt)}</div>`;
        card.hidden = false;
      },
      hide() { lastIdx = -1; card.hidden = true; },
    };
  }

  /* =========================================================================
     Shared 3D Orbit Canvas Helper (3D Globe & 3D AI Manifold)
     ========================================================================= */
  function createOrbitStage(fig, parent, opts) {
    const wrap = h('div', 'ph-canvas-wrap');
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', opts.label || 'Interactive 3D visualization');
    const hint = h('span', 'ph-canvas-hint', TOUCH ? 'drag to turn · pinch to zoom' : 'drag to orbit · scroll to zoom');
    wrap.append(canvas, hint);
    parent.appendChild(wrap);

    let yaw = opts.yaw ?? -1.5, pitch = opts.pitch ?? 0.35, zoom = opts.zoom ?? 1.0;
    let tYaw = yaw, tPitch = pitch, tZoom = zoom;
    let dragging = false, lx = 0, ly = 0, raf = 0, lastT = 0, moved = false;
    let W = 600, H = opts.height || 380;

    function resize() {
      W = stageW(wrap);
      H = Math.round(clamp(W * (opts.aspect || 0.62), opts.minH || 300, opts.maxH || 430));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      render();
    }

    function project(x, y, z) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;
      const scale = Math.min(W, H) * (opts.scaleFactor || 0.38) * zoom;
      const persp = opts.ortho ? 1 : (3.3 / (3.3 - z2));
      return {
        sx: W * 0.5 + x1 * scale * persp,
        sy: H * (opts.cyFrac || 0.52) - y2 * scale * persp,
        z: z2,
        scale: scale * persp,
      };
    }

    function render() {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const dpr = canvas.width / Math.max(1, W);
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, W, H);
      opts.draw(ctx, W, H, project, readTheme(fig), { yaw, pitch, zoom });
      ctx.restore();
    }

    function kick() {
      if (raf) return;
      lastT = performance.now();
      const step = now => {
        const dt = clamp((now - lastT) / 1000, 0, 0.05); // a slow computer can stamp a frame earlier than the press that asked for it
        lastT = now;
        const dy = tYaw - yaw, dp = tPitch - pitch, dz = tZoom - zoom;
        let active = false;
        if (!dragging && (Math.abs(dy) > 0.001 || Math.abs(dp) > 0.001 || Math.abs(dz) > 0.001)) {
          yaw += dy * Math.min(1, dt * 8);
          pitch += dp * Math.min(1, dt * 8);
          zoom += dz * Math.min(1, dt * 8);
          active = true;
        }
        if (opts.tick && opts.tick(dt)) active = true;
        render();
        if (active || dragging || (opts.keepAlive && opts.keepAlive())) {
          raf = requestAnimationFrame(step);
        } else {
          raf = 0;
        }
      };
      raf = requestAnimationFrame(step);
    }

    const pinched = addPinch(wrap, scale => {
      zoom = clamp(zoom * scale, 0.72, 1.85);
      tZoom = zoom;
      render();
    });
    wrap.addEventListener('pointerdown', e => {
      if (pinched()) return;
      dragging = true; moved = false; lx = e.clientX; ly = e.clientY;
      wrap.setPointerCapture(e.pointerId);
      kick();
    });
    wrap.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      if (pinched()) return;
      if (dragging) {
        const dx = e.clientX - lx, dy = e.clientY - ly;
        if (Math.hypot(dx, dy) > 3) moved = true;
        lx = e.clientX; ly = e.clientY;
        yaw += dx * 0.0085;
        pitch = clamp(pitch + dy * 0.0075, -1.25, 1.25);
        tYaw = yaw; tPitch = pitch;
        render();
      } else if (opts.onHover && opts.onHover(mx, my)) {
        render();
      }
    });
    wrap.addEventListener('pointerup', e => {
      if (!dragging) return;
      dragging = false;
      if (!moved && !pinched() && opts.onHover) {
        const rect = canvas.getBoundingClientRect();
        opts.onHover(e.clientX - rect.left, e.clientY - rect.top);
        render();
      }
    });
    wrap.addEventListener('pointercancel', () => { dragging = false; });
    wrap.addEventListener('wheel', e => {
      if (Math.abs(e.deltaY) < 2) return;
      e.preventDefault();
      zoom = clamp(zoom * (e.deltaY > 0 ? 0.94 : 1.06), 0.72, 1.85);
      tZoom = zoom;
      render();
    }, { passive: false });

    observeWidth(wrap, resize);
    resize();

    return {
      render,
      kick,
      flyTo(ny, np, nz) { tYaw = ny; tPitch = clamp(np, -1.25, 1.25); if (nz !== undefined) tZoom = nz; kick(); },
      reset() { tYaw = opts.yaw ?? -1.5; tPitch = opts.pitch ?? 0.35; tZoom = opts.zoom ?? 1.0; kick(); },
    };
  }

  /* =========================================================================
     FIGURE 1: The 99.998% Cloud Iceberg & Morphing Squarified Treemap
     ========================================================================= */
  function squarify(items, x, y, w, h) {
    const rects = [];
    const total = items.reduce((s, d) => s + d.val, 0) || 1;
    let rem = items.map(d => ({ ...d, area: (d.val / total) * w * h })).sort((a, b) => b.area - a.area);
    let cx = x, cy = y, cw = w, ch = h;

    function worst(row, side) {
      if (!row.length || side <= 0) return Infinity;
      const s = row.reduce((a, b) => a + b.area, 0);
      const mx = Math.max(...row.map(r => r.area));
      const mn = Math.min(...row.map(r => r.area));
      return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * Math.max(mn, 1e-6)));
    }
    function layoutRow(row) {
      const s = row.reduce((a, b) => a + b.area, 0);
      if (cw >= ch) {
        const rw = s / Math.max(1, ch);
        let ry = cy;
        row.forEach(r => { const rh = r.area / Math.max(1e-6, rw); rects.push({ ...r, x: cx, y: ry, w: rw, h: rh }); ry += rh; });
        cx += rw; cw = Math.max(0, cw - rw);
      } else {
        const rh = s / Math.max(1, cw);
        let rx = cx;
        row.forEach(r => { const rw = r.area / Math.max(1e-6, rh); rects.push({ ...r, x: rx, y: cy, w: rw, h: rh }); rx += rw; });
        cy += rh; ch = Math.max(0, ch - rh);
      }
    }

    let row = [];
    while (rem.length) {
      const side = Math.min(cw, ch);
      const nxt = rem[0];
      if (!row.length || worst([...row, nxt], side) <= worst(row, side)) {
        row.push(rem.shift());
      } else {
        layoutRow(row);
        row = [];
      }
    }
    if (row.length) layoutRow(row);
    return rects;
  }

  function buildStorage(fig, D, BIN) {
    const S = D.storage;
    let mode = 'bytes';
    let showOver = false;
    let selKey = S.media_bars[0].label;

    const ui = makeShell(fig, [], [
      { id: 'over', label: 'Hidden Overhead', pressed: false, onClick: () => { showOver = !showOver; ui.btns.over.setAttribute('aria-pressed', String(showOver)); renderExtra(); } },
    ]);

    ui.legend.innerHTML = '';
    const seg = makeSegmented([
      ['bytes', `iCloud Bytes (${S.cloud_bytes_gb.toFixed(0)} GB)`],
      ['count', `Asset Count (${fmtInt(D.meta.active_personal)})`],
      ['local', `On Mac (${S.pkg_total_gb.toFixed(1)} GB)`],
    ], 'bytes', setMode, 'Storage metric');
    ui.legend.appendChild(seg.el);

    // Pre-sample 8 crisp real photo indices per photo category for live treemap filmstrips
    const catThumbs = { ded: [], iph: [], scr: [], oth: [] };
    if (BIN) {
      const buckets = { ded: [], iph: [], scr: [], oth: [] };
      for (let i = 0; i < BIN.n; i++) {
        const g = BIN.gear[i];
        const k = (g === 1 || g === 2 || g === 3) ? 'ded' : (g === 0 ? 'iph' : (g === 4 ? 'scr' : 'oth'));
        buckets[k].push([BIN.aes[i], i]);
      }
      Object.entries(buckets).forEach(([k, arr]) => {
        arr.sort((a, b) => b[0] - a[0]);
        const picks = [];
        for (let j = 0; j < arr.length && picks.length < 8; j++) {
          const idx = arr[j][1];
          if (picks.every(p => Math.abs(p - idx) > 320)) picks.push(idx);
        }
        catThumbs[k] = picks;
      });
    }

    function getItems(m) {
      return m === 'local'
        ? S.local_ssd_bars.map(b => ({ key: b.label, short: b.label.split(' (')[0], val: b.gb, pct: +(b.gb / S.pkg_total_gb * 100).toFixed(1), sub: `${fmtInt(b.files)} files`, kind: b.kind }))
        : S.media_bars.map(b => ({
            key: b.label,
            short: b.label.replace('Dedicated Camera Photos (Sony/Canon/DJI)', 'Dedicated Photos').replace(' (HEIC / JPEG)', '').replace(' (HD / 30fps / H.264)', ''),
            val: m === 'bytes' ? b.gb : b.count,
            pct: m === 'bytes' ? b.pct_bytes : b.pct_count,
            sub: m === 'bytes' ? `${fmtInt(b.count)} items (${b.pct_count}%)` : `${fmtGB(b.gb)} (${b.pct_bytes}%)`,
            kind: 'media',
          }));
    }

    function tileStyle(label, kind) {
      if (kind !== 'media') {
        if (kind === 'cache') return { bg: ['#19396b', '#102447'], accent: '#5ca4ff', thumbs: null };
        if (kind === 'index') return { bg: ['#144d47', '#0c302c'], accent: '#3dd4be', thumbs: null };
        if (kind === 'orig') return { bg: ['#613b10', '#3d2409'], accent: '#f3ad4e', thumbs: catThumbs.ded };
        if (kind === 'db') return { bg: ['#5e1d23', '#3b1116'], accent: '#f26a63', thumbs: null };
        return { bg: ['#2c3442', '#1b2029'], accent: '#9aa5b6', thumbs: null };
      }
      if (label.includes('4K 60fps Vertical')) return { bg: ['#14428a', '#0c2754'], accent: '#5ca4ff', thumbs: null };
      if (label.includes('4K 60fps Horizontal')) return { bg: ['#1e3f73', '#122647'], accent: '#7ab6ff', thumbs: null };
      if (label.includes('Other Video')) return { bg: ['#2f3c4f', '#1d2633'], accent: '#94a6be', thumbs: null };
      if (label.includes('Dedicated')) return { bg: ['#6b4212', '#42270a'], accent: '#f5b04f', thumbs: catThumbs.ded };
      if (label.includes('iPhone')) return { bg: ['#144f48', '#0c312d'], accent: '#3dd4be', thumbs: catThumbs.iph };
      if (label.includes('Screenshot')) return { bg: ['#631f26', '#3d1217'], accent: '#f26a63', thumbs: catThumbs.scr };
      return { bg: ['#2f3542', '#1d222b'], accent: '#9aa5b6', thumbs: catThumbs.oth };
    }

    function renderExtra() {
      ui.extra.innerHTML = '';
      if (!showOver) return;
      const chips = h('div', 'ph-chips');
      [
        ['red', 'Live Photo .mov', `+${S.live_mov_gb} GB`, `${fmtInt(S.live_mov_count)} hidden companion clips`],
        ['amber', 'Duplicates', `${S.dup_gb} GB`, `${fmtInt(S.dup_assets)} items (${S.dup_meta_groups} exact + ${S.dup_perc_groups} visual)`],
        ['blue', 'Luminar Outside Photos', `${S.luminar_gb} GB`, `${fmtInt(S.luminar_count)} local JPEGs · only ${S.raw_in_photos} RAWs in iCloud`],
        ['teal', 'iCloud-Only Ratio', `${S.cloud_only_pct}%`, `${S.cloud_only_gb} GB cloud · ${S.local_orig_gb} GB on SSD`],
      ].forEach(([cls, k, v, s]) => {
        const c = h('div', `ph-chip ${cls}`);
        c.append(h('span', 'k', k), h('span', 'v', v), h('span', 's', s));
        chips.appendChild(c);
      });
      ui.extra.appendChild(chips);
    }

    // Compact obsidian canvas stage with smooth cubic-morphing treemap + iceberg waterline!
    const wrap = h('div', 'ph-obs-wrap');
    wrap.style.cursor = 'pointer';
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Morphing proportional treemap of iCloud Photos storage paired with the local Mac SSD iceberg waterline');
    wrap.appendChild(canvas);
    ui.stage.appendChild(wrap);

    let W = 720, H = 256, morphT = 1.0, raf = 0, lastT = 0;
    let fromRects = new Map(), toRects = [], curRects = [];

    function computeLayout(m, w, h) {
      const padX = 12, treeTop = 24, treeH = w < 520 ? 132 : 148;
      return squarify(getItems(m), padX, treeTop, w - padX * 2, treeH);
    }

    function setMode(m) {
      if (m === mode && toRects.length) return;
      const prevMap = new Map();
      curRects.forEach(r => prevMap.set(r.key, { x: r.x, y: r.y, w: r.w, h: r.h }));
      fromRects = prevMap;
      mode = m;
      seg.set(m);
      const nextItems = getItems(m);
      if (!nextItems.some(it => it.key === selKey)) selKey = nextItems[0].key;
      toRects = computeLayout(m, W, H);
      morphT = reducedMotion ? 1.0 : 0.0;
      updateReadout();
      kick();
    }

    function drawFrame() {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const T = readTheme(fig);
      const dpr = canvas.width / Math.max(1, W);
      const compact = W < 520, tiny = W < 360;
      const padX = 12, treeTop = 24, treeH = compact ? 132 : 148;
      const pw = W - padX * 2;
      const sm = morphT * morphT * (3 - 2 * morphT);

      ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H);

      // Header telemetry inside obsidian chamber
      ctx.font = `600 10px ${T.mono}`;
      ctx.fillStyle = 'rgba(216, 226, 244, 0.72)';
      ctx.textAlign = 'left';
      const headTxt = mode === 'bytes'
        ? (tiny ? `TREEMAP · ${S.cloud_bytes_gb.toFixed(1)} GB (76.6% VIDEO)` : `PROPORTIONAL TREEMAP · ${S.cloud_bytes_gb.toFixed(1)} GB ORIGINALS (76.6% VIDEO)`)
        : mode === 'count'
          ? (tiny ? `TREEMAP · ${fmtInt(D.meta.active_personal)} ASSETS (92.1% PHOTOS)` : `PROPORTIONAL TREEMAP · ${fmtInt(D.meta.active_personal)} ACTIVE ASSETS (92.1% PHOTOS)`)
          : (tiny ? `MAC SSD · ${S.pkg_total_gb.toFixed(1)} GB (${S.pkg_non_orig_pct}% CACHES)` : `MAC SSD BUNDLE · ${S.pkg_total_gb.toFixed(2)} GB (${S.pkg_non_orig_pct}% CACHES & INDEXES)`);
      ctx.fillText(fitText(ctx, pw, headTxt, headTxt.replace('PROPORTIONAL ', ''), headTxt.replace(/ \(.*/, '')), padX, 15);

      // Interpolate and draw morphing treemap tiles
      curRects = toRects.map(r => {
        const f = fromRects.get(r.key);
        if (!f || sm >= 0.999) return { ...r };
        return { ...r, x: lerp(f.x, r.x, sm), y: lerp(f.y, r.y, sm), w: lerp(f.w, r.w, sm), h: lerp(f.h, r.h, sm) };
      });

      curRects.forEach(r => {
        const gap = 2.2;
        const rw = Math.max(2, r.w - gap * 2), rh = Math.max(2, r.h - gap * 2);
        const rx = Math.min(r.x + gap, r.x + r.w - rw), ry = Math.min(r.y + gap, r.y + r.h - rh); // four files are thinner than the gap
        const st = tileStyle(r.key, r.kind);
        const active = r.key === selKey;

        ctx.save();
        ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, 6); ctx.clip();

        const g = ctx.createLinearGradient(rx, ry, rx, ry + rh);
        g.addColorStop(0, st.bg[0]);
        g.addColorStop(1, st.bg[1]);
        ctx.fillStyle = g;
        ctx.fillRect(rx, ry, rw, rh);

        // Luminous top accent hairline
        ctx.fillStyle = st.accent;
        ctx.globalAlpha = active ? 0.98 : 0.72;
        ctx.fillRect(rx, ry, rw, active ? 2.5 : 1.6);
        ctx.globalAlpha = 1;

        // Embedded real-photo filmstrip inside photo-bearing tiles!
        if (st.thumbs && st.thumbs.length && rw > 54 && rh > 58 && window.__phThumb) {
          const thSz = clamp(Math.floor(Math.min(28, rh * 0.30)), 18, 28);
          const nFit = Math.min(st.thumbs.length, Math.floor((rw - 12) / (thSz + 3)));
          const py = ry + rh - thSz - 6;
          for (let ti = 0; ti < nFit; ti++) {
            const px = rx + 7 + ti * (thSz + 3);
            ctx.save();
            ctx.beginPath(); ctx.roundRect(px, py, thSz, thSz, 3); ctx.clip();
            window.__phThumb.drawAt(ctx, st.thumbs[ti], px, py, thSz, thSz, false);
            ctx.restore();
            ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.roundRect(px, py, thSz, thSz, 3); ctx.stroke();
          }
        }

        // Adaptive crisp text labels
        const inW = rw - 14, inH = rh - 10;
        if (inW > 52 && inH > 28) {
          const valStr = mode === 'count' ? fmtInt(r.val) : `${r.val.toFixed(r.val >= 100 ? 1 : 2)} GB`;
          ctx.fillStyle = '#f5f8ff';
          ctx.font = `600 ${inW > 118 ? 11.2 : 9.8}px ${T.sans}`;
          ctx.textAlign = 'left';
          let titleStr = zhT(r.short);
          while (titleStr.length > 4 && ctx.measureText(titleStr).width > inW) titleStr = titleStr.replace(/.…?$/, '…');
          ctx.fillText(titleStr, rx + 7, ry + 18);
          ctx.fillStyle = st.accent;
          ctx.font = `600 ${inW > 118 ? 10.2 : 9.2}px ${T.mono}`;
          ctx.fillText(fitText(ctx, inW, `${valStr} · ${r.pct}%`, valStr, `${r.pct}%`), rx + 7, ry + 32);
          if (inW > 130 && inH > 50) {
            ctx.fillStyle = 'rgba(220, 230, 248, 0.72)';
            ctx.font = `400 10px ${T.sans}`;
            ctx.fillText(fitText(ctx, inW, r.sub, r.sub.replace(/ \(.*/, '')), rx + 7, ry + 45);
          }
        } else if (inW > 22 && inH > 16) {
          ctx.fillStyle = '#e8eefc';
          ctx.font = `600 10px ${T.mono}`;
          ctx.textAlign = 'center';
          ctx.fillText(`${r.pct}%`, rx + rw * 0.5, ry + rh * 0.5 + 3);
        }
        ctx.restore();

        // Crisp bevel / active glow border
        ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, 6);
        ctx.strokeStyle = active ? '#ffffff' : 'rgba(255,255,255,0.14)';
        ctx.lineWidth = active ? 1.8 : 0.9;
        ctx.stroke();
      });

      // Lower Submerged iCloud Iceberg Waterline Cross-Section (inside the same compact obsidian panel!)
      const iceY = treeTop + treeH + 22;
      ctx.font = `600 10px ${T.mono}`;
      ctx.fillStyle = 'rgba(196, 212, 238, 0.72)';
      ctx.textAlign = 'left';
      ctx.fillText(
        fitText(ctx, pw,
          'iCLOUD ICEBERG WATERLINE · 0.012 GB LOCAL ORIGINALS (0.002%) vs 527.7 GB CLOUD-ONLY (99.998%)',
          'iCLOUD ICEBERG · 0.012 GB LOCAL (0.002%) vs 527.7 GB CLOUD (99.998%)',
          'iCLOUD ICEBERG · 0.002% LOCAL vs 99.998% CLOUD',
          'ICEBERG · 0.002% LOCAL'),
        padX, iceY - 7
      );

      const tipW = Math.max(6, (S.local_orig_gb / S.cloud_bytes_gb) * pw);
      // Submerged 99.998% cloud vault bar
      ctx.beginPath(); ctx.roundRect(padX + tipW + 2, iceY, Math.max(0, pw - tipW - 2), 16, 4);
      const cg = ctx.createLinearGradient(padX, iceY, padX + pw, iceY);
      cg.addColorStop(0, 'rgba(34, 130, 238, 0.28)');
      cg.addColorStop(1, 'rgba(22, 68, 138, 0.36)');
      ctx.fillStyle = cg; ctx.fill();
      ctx.strokeStyle = 'rgba(96, 172, 255, 0.45)'; ctx.lineWidth = 0.9; ctx.stroke();

      // Glowing amber 0.002% local tip above waterline
      ctx.beginPath(); ctx.roundRect(padX, iceY, tipW, 16, 3);
      ctx.fillStyle = '#f5ad45'; ctx.fill();
      ctx.font = `600 10px ${T.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = '#9fd0ff';
      ctx.fillText(
        fitText(ctx, pw - tipW - 16,
          `${S.cloud_only_gb.toFixed(1)} GB cloud-only (${S.cloud_only_pct}%) · 0 of 2,201 videos local`,
          `${S.cloud_only_gb.toFixed(0)} GB cloud · 0 videos local`),
        padX + pw * 0.52, iceY + 11.2
      );

      // Telescoping expansion rays from the 0.002% tip into the 15.54 GB Mac SSD breakdown bar
      const macY = iceY + 29;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(padX, iceY + 16); ctx.lineTo(padX, macY);
      ctx.moveTo(padX + tipW, iceY + 16); ctx.lineTo(padX + Math.min(pw * 0.14, 92), macY);
      ctx.strokeStyle = 'rgba(245, 173, 69, 0.72)'; ctx.setLineDash([2.5, 2]); ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();

      let mx = padX;
      const macCols = { cache: '#2b6fd6', index: '#1d8a7b', orig: '#d98c24', db: '#cf4844', other: '#5c6678' };
      S.local_ssd_bars.forEach(b => {
        const sw = Math.max(3, (b.gb / S.pkg_total_gb) * pw);
        ctx.beginPath(); ctx.roundRect(mx, macY, Math.max(1.5, sw - 2), 16, 3.5);
        ctx.fillStyle = macCols[b.kind] || '#5c6678'; ctx.fill();
        if (sw > 56) {
          const shortB = b.kind === 'cache' ? 'Caches 8.1 GB' : (b.kind === 'index' ? 'Search 5.1 GB' : (b.kind === 'orig' ? 'Orig 0.012 GB' : (b.kind === 'db' ? 'SQLite' : 'Other')));
          ctx.font = `600 10px ${T.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
          ctx.fillText(fitText(ctx, sw - 8, shortB, shortB.split(' ')[0]), mx + sw * 0.5, macY + 11);
        }
        mx += sw;
      });
      ctx.font = `500 10px ${T.mono}`; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(196, 212, 238, 0.64)';
      ctx.fillText(
        fitText(ctx, pw,
          `Mac SSD bundle (${S.pkg_total_gb.toFixed(2)} GB): ${S.pkg_non_orig_pct}% thumbnails, search index & SQLite · 0.1% originals`,
          `Mac SSD (${S.pkg_total_gb.toFixed(1)} GB): 99.9% cache · 0.1% originals`,
          `Mac SSD: 99.9% cache · 0.1% originals`),
        padX, macY + 27
      );

      ctx.restore();
    }

    function kick() {
      if (raf) return;
      lastT = performance.now();
      const step = now => {
        const dt = clamp((now - lastT) / 1000, 0, 0.05);
        lastT = now;
        if (morphT < 1.0) {
          morphT = Math.min(1.0, morphT + dt * 2.2);
          drawFrame();
          raf = requestAnimationFrame(step);
        } else {
          drawFrame();
          raf = 0;
        }
      };
      raf = requestAnimationFrame(step);
    }

    function updateReadout() {
      const items = getItems(mode);
      const cur = items.find(x => x.key === selKey) || items[0];
      ui.readout.innerHTML = `<span><strong>${esc(cur.key)}</strong> · ${mode === 'count' ? fmtInt(cur.val) + ' assets' : fmtGB(cur.val)} (${cur.pct}%)</span><span>${esc(cur.sub)} · <span class="blue">99.998% of original bytes offloaded to iCloud</span></span>`;
    }

    function resize() {
      W = stageW(wrap);
      H = W < 520 ? 236 : 254;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      toRects = computeLayout(mode, W, H);
      morphT = 1.0;
      drawFrame();
    }

    function pickTile(e) {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      const hit = curRects.find(r => mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h);
      if (hit && hit.key !== selKey) {
        selKey = hit.key;
        drawFrame();
        updateReadout();
      }
    }
    canvas.addEventListener('pointermove', pickTile);
    canvas.addEventListener('click', pickTile);

    onThumbReady(() => drawFrame());
    observeWidth(wrap, resize);
    resize();
    updateReadout();

    return {
      act(cmd) {
        if (cmd === 'mode-bytes') setMode('bytes');
        else if (cmd === 'mode-count') setMode('count');
        else if (cmd === 'mode-local') setMode('local');
        else if (cmd === 'toggle-overhead') { showOver = true; ui.btns.over.setAttribute('aria-pressed', 'true'); renderExtra(); }
      },
    };
  }

  /* =========================================================================
     FIGURE 2 (HERO): 25,515-Photo WebGL2 3D/2D Morphing CLIP Photo Galaxy
                      5 Sculptural GPU Layouts (3D Galaxy / 2D Atlas / Color Sphere /
                      Time Helix / 200x128 Photo Wall) + Live 512-d Visual Twin
                      Constellation + Cinematic Guided Fly-Through Tour
     ========================================================================= */
  function buildEmbedding(fig, D, BIN) {
    const E = D.embedding;
    const clusters = E.clusters;
    const tilesMeta = E.tiles;
    const lensLut = E.lens_lut || ['—'];
    const hubs = D.atlas.hubs || [];
    const tourStops = (E.tour && E.tour.length) ? E.tour : [];
    const tilesBase = (fig.getAttribute('data-src') || '').replace(/overview\.json$/, 'tiles/');
    const z3Arr = BIN.z3 || new Float32Array(BIN.n).fill(0.5);
    const nnArr = BIN.nn || null;
    const nnSimArr = BIN.nnSim || null;

    const LAYOUTS = [
      { id: 0, key: 'galaxy', label: '3D Galaxy', is3d: true, yaw: 0.38, pitch: 0.24, dist: 2.62 },
      { id: 1, key: 'atlas', label: '2D Atlas', is3d: false, yaw: 0.0, pitch: 0.0, dist: 2.38 },
      { id: 2, key: 'sphere', label: 'Color Sphere', is3d: true, yaw: 0.42, pitch: 0.22, dist: 2.66 },
      { id: 3, key: 'helix', label: 'Time Helix', is3d: true, yaw: 0.30, pitch: 0.16, dist: 2.74 },
      { id: 4, key: 'wall', label: 'Photo Wall', is3d: false, yaw: 0.0, pitch: 0.0, dist: 2.26 },
    ];

    let modeFrom = 0, modeTo = 0, morphT = 1.0;
    let colorMode = 'rgb'; // 'rgb' | 'time' | 'gear' | 'aes' | 'cluster'
    let activeProbe = -1;
    let focusCluster = -1;
    let replayFrac = 1.0, playing = false;
    let touring = false, tourIdx = 0, tourTimer = 0;

    // 3D perspective orbit/pan/zoom camera state
    let tx = 0, ty = 0, tz = 0, yaw = 0.38, pitch = 0.24, dist = 2.62;
    let tTx = 0, tTy = 0, tTz = 0, tYaw = 0.38, tPitch = 0.24, tDist = 2.62;
    let hoverIdx = -1, pinnedIdx = -1;
    let pulseT = 0;
    let isVisible = true;
    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(entries => {
        isVisible = entries.some(e => e.isIntersecting);
      }, { threshold: 0.05 }).observe(fig);
    }

    const ui = makeShell(fig, [], [
      { id: 'rgb', label: 'Photos', pressed: true, onClick: () => { clearPin(); setLens('rgb'); } },
      { id: 'time', label: 'Time', pressed: false, onClick: () => { clearPin(); setLens('time'); } },
      { id: 'gear', label: 'Camera', pressed: false, onClick: () => { clearPin(); setLens('gear'); } },
      { id: 'aes', label: 'Aesthetic', pressed: false, onClick: () => { clearPin(); setLens('aes'); } },
      { id: 'cluster', label: '14 Worlds', pressed: false, onClick: () => { clearPin(); setLens('cluster'); } },
    ]);

    // Replace left legend with sleek segmented 5-Layout Morphing Switcher
    ui.legend.innerHTML = '';
    const layoutBar = h('div', 'ph-layout-bar');
    layoutBar.setAttribute('role', 'group');
    layoutBar.setAttribute('aria-label', 'Embedding 3D/2D layout');
    const layoutBtns = {};
    LAYOUTS.forEach(ly => {
      const b = h('button', '', ly.label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(ly.id === modeTo));
      b.addEventListener('click', () => { clearPin(); setLayout(ly.id); });
      layoutBar.appendChild(b);
      layoutBtns[ly.id] = b;
    });
    ui.legend.appendChild(layoutBar);

    // Row 2: Zero-shot CLIP text search pills + Tour / Random Twin / Replay triggers
    ui.sub.hidden = false;
    ui.sub.appendChild(h('span', 'ph-sublbl', 'CLIP search:'));
    const probeBtns = [];
    E.probes.forEach((pr, pi) => {
      const b = h('button', '', pr.label);
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => { clearPin(); toggleProbe(pi); });
      ui.sub.appendChild(b);
      probeBtns.push(b);
    });
    const tourBtn = h('button', 'run', '▶ Fly Tour');
    tourBtn.type = 'button'; tourBtn.setAttribute('aria-pressed', 'false');
    tourBtn.addEventListener('click', toggleTour);
    const surpriseBtn = h('button', '', '✦ Random Twin');
    surpriseBtn.type = 'button';
    surpriseBtn.addEventListener('click', jumpRandomTwin);
    const replayBtn = h('button', 'run', '⏱ Replay');
    replayBtn.type = 'button'; replayBtn.setAttribute('aria-pressed', 'false');
    replayBtn.addEventListener('click', () => { clearPin(); toggleReplay(); });
    ui.sub.append(tourBtn, surpriseBtn, replayBtn);

    // Precompute marching-squares topographic KDE contour segments for 2D Atlas mode
    const kdeN = E.kde_size;
    const kde = E.kde;
    const contourLevels = [28, 68, 122, 185];
    const contourSegs = contourLevels.map(lv => {
      const segs = [];
      const val = (ix, iy) => kde[iy * kdeN + ix] || 0;
      for (let iy = 0; iy < kdeN - 1; iy++) {
        for (let ix = 0; ix < kdeN - 1; ix++) {
          const v0 = val(ix, iy), v1 = val(ix + 1, iy), v2 = val(ix + 1, iy + 1), v3 = val(ix, iy + 1);
          const pts = [];
          const interp = (a, b) => clamp((lv - a) / (b - a || 1), 0, 1);
          if ((v0 >= lv) !== (v1 >= lv)) pts.push([(ix + interp(v0, v1)) / kdeN, iy / kdeN]);
          if ((v1 >= lv) !== (v2 >= lv)) pts.push([(ix + 1) / kdeN, (iy + interp(v1, v2)) / kdeN]);
          if ((v2 >= lv) !== (v3 >= lv)) pts.push([(ix + 1 - interp(v2, v3)) / kdeN, (iy + 1) / kdeN]);
          if ((v3 >= lv) !== (v0 >= lv)) pts.push([ix / kdeN, (iy + 1 - interp(v3, v0)) / kdeN]);
          if (pts.length >= 2) segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
        }
      }
      return segs;
    });

    // Dual-layer Observatory Cinema Stage
    const wrap = h('div', 'ph-obs-wrap');
    wrap.style.background = 'radial-gradient(ellipse at 32% 42%, rgba(28,44,78,0.62) 0%, rgba(16,22,38,0.82) 45%, #060911 92%)';
    const glCanvas = document.createElement('canvas');
    glCanvas.setAttribute('role', 'img');
    glCanvas.setAttribute('aria-label', 'Interactive 3D and 2D WebGL2 CLIP ViT-B/32 embedding galaxy displaying all 25,515 personal photographs with live 512-d visual twins');
    const hudCanvas = document.createElement('canvas');
    hudCanvas.className = 'ph-obs-overlay';
    hudCanvas.setAttribute('aria-hidden', 'true');

    const hud = h('div', 'ph-obs-hud');
    const bPlus = h('button', '', '+'); bPlus.type = 'button'; bPlus.title = 'Zoom in'; bPlus.setAttribute('aria-label', 'Zoom in');
    const bMinus = h('button', '', '−'); bMinus.type = 'button'; bMinus.title = 'Zoom out'; bMinus.setAttribute('aria-label', 'Zoom out');
    const bRst = h('button', '', '↺'); bRst.type = 'button'; bRst.title = 'Reset camera & selection'; bRst.setAttribute('aria-label', 'Reset camera & selection');
    bPlus.addEventListener('click', () => { stopTour(); tDist = clamp(tDist * 0.68, 0.16, 4.6); kick(); });
    bMinus.addEventListener('click', () => { stopTour(); tDist = clamp(tDist * 1.42, 0.16, 4.6); kick(); });
    bRst.addEventListener('click', resetView);
    hud.append(bPlus, bMinus, bRst);

    // Floating Guided Tour Narration Banner
    const tourBanner = h('div', 'ph-tour-banner');
    tourBanner.hidden = true;

    // Frosted Specimen + Clickable 4-Photo 512-d Visual Twins Inspector Card
    const card = h('div', 'ph-obs-card has-twins');
    card.hidden = true;
    const cardMain = h('div', 'oc-main');
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.className = 'oc-thumb'; thumbCanvas.setAttribute('aria-hidden', 'true'); thumbCanvas.width = 136; thumbCanvas.height = 136;
    const cardInfo = h('div', 'oc-info');
    cardMain.append(thumbCanvas, cardInfo);

    const twinsWrap = h('div', 'oc-twins-wrap');
    const twinsLbl = h('div', 'oc-twins-lbl');
    twinsLbl.innerHTML = `<span>512-d CLIP Visual Twins</span><span>${TAP.toLowerCase()} to fly</span>`;
    const twinsGrid = h('div', 'oc-twins-grid');
    const twinSlots = Array.from({ length: 4 }, () => {
      const btn = h('button', 'oc-twin-btn');
      btn.type = 'button';
      const cv = document.createElement('canvas');
      cv.width = 80; cv.height = 80;
      cv.setAttribute('aria-hidden', 'true');
      const meta = h('div', 'ot-meta');
      const yrSp = h('span', '', '');
      const simSp = h('span', 'ot-sim', '');
      meta.append(yrSp, simSp);
      btn.append(cv, meta);
      twinsGrid.appendChild(btn);
      return { btn, cv, yrSp, simSp, idx: -1 };
    });
    twinSlots.forEach(sl => {
      sl.btn.addEventListener('click', e => {
        e.stopPropagation();
        if (sl.idx >= 0) flyToPhoto(sl.idx, true);
      });
    });
    twinsWrap.append(twinsLbl, twinsGrid);

    const closeBtn = h('button', 'oc-close', '×');
    closeBtn.type = 'button'; closeBtn.title = 'Unpin photo'; closeBtn.setAttribute('aria-label', 'Unpin photo'); closeBtn.hidden = true;
    closeBtn.addEventListener('click', e => {
      e.stopPropagation();
      stopTour();
      pinnedIdx = -1; card.classList.remove('pinned'); closeBtn.hidden = true; card.hidden = true; render();
    });
    card.append(cardMain, twinsWrap, closeBtn);

    const hint = h('span', 'ph-obs-hint', 'WebGL2 · 25,515 photos · 3D Galaxy · loading Tier-0…');
    wrap.append(glCanvas, hudCanvas, hud, tourBanner, card, hint);
    ui.stage.appendChild(wrap);

    let W = 780, H = 485, raf = 0, lastT = 0;

    // Two-tier Morton WebP Sprite Pyramid state
    const T0_CNT = tilesMeta ? tilesMeta.t0.count : 4;
    const T1_CNT = tilesMeta ? tilesMeta.t1.count : 25;
    const T1_SLOTS = 16;
    const t0Ready = new Int32Array(4);
    const t0Bitmaps = new Array(T0_CNT).fill(null);
    const t1Bitmaps = new Array(T1_CNT).fill(null);
    const t1Slot = new Int32Array(25).fill(-1);
    const slotOwner = new Int32Array(T1_SLOTS).fill(-1);
    const slotStamp = new Float64Array(T1_SLOTS);
    const t1Loading = new Set();
    let t0LoadedCnt = 0, t1FetchedCnt = 0, lruClock = 0, inFlight = 0;

    // Exact JS mirror of GPU layoutPos(idx, mode) for 3D camera fly-to, twin arcs, and front-most picking!
    const calTime = new Float32Array(BIN.n);
    for (let i = 0; i < BIN.n; i++) {
      calTime[i] = clamp((BIN.year[i] + BIN.doy[i] / 365.25 - 2019) / 8, 0, 1);
    }
    function layoutPosRaw(idx, mode) {
      if (mode === 0) {
        const x = (BIN.x[idx] - 0.5) * 2.15;
        const y = (BIN.y[idx] - 0.5) * 1.95;
        const z = (z3Arr[idx] - 0.5) * 1.38 + (0.20 - (x * x + y * y) * 0.12);
        return [x, y, z];
      }
      if (mode === 1) {
        return [(BIN.x[idx] - 0.5) * 2.15, (BIN.y[idx] - 0.5) * 1.95, 0.0];
      }
      if (mode === 2) {
        const ang = (BIN.hue[idx] / 255) * Math.PI * 2;
        const phi = ((BIN.lum[idx] / 255) - 0.5) * 2.55;
        const rad = 0.42 + Math.pow(BIN.sat[idx] / 255, 0.65) * 0.66;
        const cp = Math.cos(phi);
        return [Math.cos(ang) * cp * rad, Math.sin(phi) * 0.88, Math.sin(ang) * cp * rad];
      }
      if (mode === 3) {
        const t = calTime[idx];
        const turns = t * 8.0 * Math.PI * 2;
        const g = BIN.gear[idx];
        const isDed = (g === 1 || g === 2 || g === 3) ? 1 : 0;
        const r = (isDed ? 0.86 : 0.46) + (BIN.x[idx] - 0.5) * 0.20;
        return [Math.cos(turns) * r, (t - 0.5) * 1.85, Math.sin(turns) * r];
      }
      return [(BIN.gx[idx] - 0.5) * 2.65, (BIN.gy[idx] - 0.5) * 1.66, 0.0];
    }
    function photoPos3D(idx) {
      if (morphT >= 0.999 || modeFrom === modeTo) return layoutPosRaw(idx, modeTo);
      const a = layoutPosRaw(idx, modeFrom);
      const b = layoutPosRaw(idx, modeTo);
      const sm = morphT * morphT * (3 - 2 * morphT);
      const sw = Math.sin(sm * Math.PI) * 0.16;
      const x = lerp(a[0], b[0], sm);
      const y = lerp(a[1], b[1], sm);
      const z = lerp(a[2], b[2], sm);
      return [x - z * sw, y, z + x * sw];
    }

    // Perspective camera basis & projection (100% shared between GLSL & JS!)
    const FOV_SCALE = 1 / Math.tan((21 * Math.PI) / 180);
    function getCamBasis() {
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const px = tx + dist * cp * sy;
      const py = ty + dist * sp;
      const pz = tz + dist * cp * cy;
      const fx = -cp * sy, fy = -sp, fz = -cp * cy;
      const rx = cy, ry = 0, rz = -sy;
      const ux = -sp * sy, uy = cp, uz = -sp * cy;
      return { px, py, pz, fx, fy, fz, rx, ry, rz, ux, uy, uz, aspect: Math.max(0.5, W / Math.max(1, H)) };
    }
    function project3D(x, y, z, cam) {
      const dx = x - cam.px, dy = y - cam.py, dz = z - cam.pz;
      const vz = dx * cam.fx + dy * cam.fy + dz * cam.fz;
      if (vz <= 0.06) return null;
      const vx = dx * cam.rx + dy * cam.ry + dz * cam.rz;
      const vy = dx * cam.ux + dy * cam.uy + dz * cam.uz;
      const ndcX = (vx * FOV_SCALE / cam.aspect) / vz;
      const ndcY = (vy * FOV_SCALE) / vz;
      return { sx: (ndcX * 0.5 + 0.5) * W, sy: (0.5 - ndcY * 0.5) * H, vz };
    }

    function getActiveTwins() {
      const act = hoverIdx >= 0 ? hoverIdx : pinnedIdx;
      if (act < 0) return [-1, -1, -1, -1, -1];
      if (!nnArr) return [act, -1, -1, -1, -1];
      const k = act * 4;
      return [act, nnArr[k], nnArr[k + 1], nnArr[k + 2], nnArr[k + 3]];
    }

    // Initialize WebGL2 3D/2D Instanced Photo Galaxy Engine
    const gl = glCanvas.getContext('webgl2', { alpha: true, antialias: true, depth: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    let glState = null;

    if (gl) {
      const vsSrc = `#version 300 es
        precision highp float;
        layout(location = 0) in vec2 a_corner;
        layout(location = 1) in vec3 a_tsne3;
        layout(location = 2) in vec2 a_grid;
        layout(location = 3) in vec3 a_rgb;
        layout(location = 4) in vec3 a_hsv;
        layout(location = 5) in vec4 a_meta;     // gear, aes, cluster, calTime
        layout(location = 6) in vec4 a_probes0;
        layout(location = 7) in vec4 a_probes1;

        uniform vec2 u_res;
        uniform vec3 u_camPos;
        uniform vec3 u_camR;
        uniform vec3 u_camU;
        uniform vec3 u_camF;
        uniform float u_fov;
        uniform int u_modeFrom;
        uniform int u_modeTo;
        uniform float u_morphT;
        uniform float u_replay;
        uniform int u_probe;
        uniform int u_focusCl;
        uniform int u_pass;
        uniform int u_hasHi;
        uniform int u_dimBg;
        uniform int u_twins[5];
        uniform int u_t0Ready[4];
        uniform int u_t1Slot[25];

        out vec2 v_uv0;
        out vec2 v_uv1;
        out vec2 v_q;
        out vec3 v_rgb;
        out vec4 v_meta;
        out float v_layer0;
        out float v_t0Ok;
        out float v_slot1;
        out float v_alpha;
        out float v_hot;
        out float v_twinRole;
        out float v_depth;
        out float v_pxSz;
        out float v_fogAmt;

        vec3 layoutPos(int m) {
          if (m == 0) {
            float x = (a_tsne3.x - 0.5) * 2.15;
            float y = (a_tsne3.y - 0.5) * 1.95;
            float z = (a_tsne3.z - 0.5) * 1.38 + (0.20 - (x * x + y * y) * 0.12);
            return vec3(x, y, z);
          }
          if (m == 1) {
            return vec3((a_tsne3.x - 0.5) * 2.15, (a_tsne3.y - 0.5) * 1.95, 0.0);
          }
          if (m == 2) {
            float ang = a_hsv.x * 6.2831853;
            float phi = (a_hsv.z - 0.5) * 2.55;
            float rad = 0.42 + pow(a_hsv.y, 0.65) * 0.66;
            float cp = cos(phi);
            return vec3(cos(ang) * cp * rad, sin(phi) * 0.88, sin(ang) * cp * rad);
          }
          if (m == 3) {
            float t = a_meta.w;
            float turns = t * 8.0 * 6.2831853;
            float isDed = (a_meta.x >= 0.5 && a_meta.x <= 3.5) ? 1.0 : 0.0;
            float r = mix(0.46, 0.86, isDed) + (a_tsne3.x - 0.5) * 0.20;
            return vec3(cos(turns) * r, (t - 0.5) * 1.85, sin(turns) * r);
          }
          return vec3((a_grid.x - 0.5) * 2.65, (a_grid.y - 0.5) * 1.66, 0.0);
        }

        float layoutCardWorld(int m) {
          if (m == 4) return 0.0126;
          if (m == 1) return 0.024;
          if (m == 3) return 0.028;
          return 0.032;
        }

        void main() {
          int id = gl_InstanceID;
          if (a_meta.w > u_replay) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

          float pScore = 0.0;
          if (u_probe >= 0) {
            if (u_probe == 0) pScore = a_probes0.x;
            else if (u_probe == 1) pScore = a_probes0.y;
            else if (u_probe == 2) pScore = a_probes0.z;
            else if (u_probe == 3) pScore = a_probes0.w;
            else if (u_probe == 4) pScore = a_probes1.x;
            else if (u_probe == 5) pScore = a_probes1.y;
            else if (u_probe == 6) pScore = a_probes1.z;
            else pScore = a_probes1.w;
          }

          float twinRole = 0.0;
          if (id == u_twins[0]) twinRole = 2.0;
          else if (id == u_twins[1] || id == u_twins[2] || id == u_twins[3] || id == u_twins[4]) twinRole = 1.0;

          bool isHit = (twinRole > 0.5);
          if (u_probe >= 0 && pScore >= 0.53) isHit = true;
          else if (u_focusCl >= 0 && int(a_meta.z + 0.5) == u_focusCl) isHit = true;

          if (u_hasHi == 1) {
            if (u_pass == 0 && isHit) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
            if (u_pass == 1 && !isHit) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          }

          float sm = u_morphT * u_morphT * (3.0 - 2.0 * u_morphT);
          vec3 pA = layoutPos(u_modeFrom);
          vec3 pB = layoutPos(u_modeTo);
          vec3 pos = mix(pA, pB, sm);
          float sw = sin(sm * 3.1415926) * 0.16;
          pos = vec3(pos.x - pos.z * sw, pos.y, pos.z + pos.x * sw);

          if (u_probe >= 0 && pScore >= 0.53 && twinRole < 0.5) {
            pos -= u_camF * (0.14 * clamp((pScore - 0.50) * 2.0, 0.2, 1.0));
          }
          if (twinRole > 0.5) {
            pos -= u_camF * (twinRole > 1.5 ? 0.08 : 0.05);
          }

          vec3 d = pos - u_camPos;
          float vz = dot(d, u_camF);
          if (vz <= 0.06) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          float vx = dot(d, u_camR);
          float vy = dot(d, u_camU);
          float aspect = max(0.5, u_res.x / max(1.0, u_res.y));
          vec2 ndcC = vec2((vx * u_fov / aspect) / vz, (vy * u_fov) / vz);
          if (abs(ndcC.x) > 1.18 || abs(ndcC.y) > 1.18) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

          float nearP = 0.04, farP = 24.0;
          float ndcZ = ((farP + nearP) * vz - 2.0 * farP * nearP) / ((farP - nearP) * vz);
          if (twinRole > 1.5) ndcZ = min(ndcZ, -0.96);
          else if (twinRole > 0.5) ndcZ = min(ndcZ, -0.92);

          float wSz = mix(layoutCardWorld(u_modeFrom), layoutCardWorld(u_modeTo), sm);
          float pxSz = wSz * (u_fov * u_res.y * 0.5) / vz;
          bool isWall = (u_modeTo == 4 && sm > 0.85);
          pxSz = isWall ? clamp(pxSz, 2.6, 54.0) : clamp(pxSz, 3.6, 44.0);
          if (u_dimBg == 1 && u_pass == 1 && !isWall && twinRole < 0.5) pxSz *= 1.36;
          if (twinRole > 1.5) pxSz = max(pxSz * 1.75, 24.0);
          else if (twinRole > 0.5) pxSz = max(pxSz * 1.48, 19.0);

          vec2 quadOff = (a_corner - 0.5) * pxSz;
          vec2 ndc = ndcC + quadOff / (u_res * 0.5);
          gl_Position = vec4(ndc, ndcZ, 1.0);

          vec2 insetC = vec2(mix(0.03, 0.97, a_corner.x), mix(0.97, 0.03, a_corner.y));
          int layer0 = id >> 13;
          int cell0 = id & 8191;
          v_uv0 = (vec2(float(cell0 & 127), float(cell0 >> 7)) + insetC) / vec2(128.0, 64.0);
          v_layer0 = float(layer0);
          v_t0Ok = float(u_t0Ready[layer0]);

          int tile1 = id >> 10;
          int cell1 = id & 1023;
          v_uv1 = (vec2(float(cell1 & 31), float(cell1 >> 5)) + insetC) / 32.0;
          v_slot1 = float(u_t1Slot[tile1]);

          v_q = a_corner;
          v_rgb = a_rgb;
          v_meta = a_meta;
          v_alpha = (u_dimBg == 1 && u_pass == 0) ? 0.14 : 0.99;
          v_hot = (u_probe >= 0 && pScore >= 0.53 && twinRole < 0.5) ? clamp((pScore - 0.50) * 2.0, 0.25, 1.0) : 0.0;
          v_twinRole = twinRole;
          v_depth = vz;
          v_pxSz = pxSz;
          float is3dA = (u_modeFrom == 0 || u_modeFrom == 2 || u_modeFrom == 3) ? 1.0 : 0.0;
          float is3dB = (u_modeTo == 0 || u_modeTo == 2 || u_modeTo == 3) ? 1.0 : 0.0;
          v_fogAmt = mix(is3dA, is3dB, sm);
        }
      `;

      const fsSrc = `#version 300 es
        precision highp float;
        precision highp sampler2DArray;

        uniform sampler2DArray u_t0Tex;
        uniform sampler2DArray u_t1Tex;
        uniform int u_lens;

        in vec2 v_uv0;
        in vec2 v_uv1;
        in vec2 v_q;
        in vec3 v_rgb;
        in vec4 v_meta;
        in float v_layer0;
        in float v_t0Ok;
        in float v_slot1;
        in float v_alpha;
        in float v_hot;
        in float v_twinRole;
        in float v_depth;
        in float v_pxSz;
        in float v_fogAmt;

        out vec4 outColor;

        vec3 gearColor(int g) {
          if (g == 0) return vec3(0.345, 0.580, 0.961);
          if (g == 1) return vec3(0.949, 0.651, 0.286);
          if (g == 2) return vec3(0.898, 0.435, 0.345);
          if (g == 3) return vec3(0.267, 0.796, 0.722);
          if (g == 4) return vec3(0.878, 0.322, 0.388);
          return vec3(0.541, 0.576, 0.639);
        }
        vec3 aesColor(float a) {
          if (a < 0.25) return mix(vec3(0.725, 0.227, 0.243), vec3(0.361, 0.337, 0.541), a / 0.25);
          if (a < 0.50) return mix(vec3(0.361, 0.337, 0.541), vec3(0.267, 0.541, 0.831), (a - 0.25) / 0.25);
          if (a < 0.72) return mix(vec3(0.267, 0.541, 0.831), vec3(0.918, 0.682, 0.306), (a - 0.50) / 0.22);
          return mix(vec3(0.918, 0.682, 0.306), vec3(0.345, 0.941, 0.824), clamp((a - 0.72) / 0.28, 0.0, 1.0));
        }
        vec3 clusterColor(int c) {
          if (c == 0) return vec3(0.878, 0.557, 0.271);
          if (c == 1) return vec3(0.420, 0.549, 0.902);
          if (c == 2) return vec3(0.235, 0.682, 0.639);
          if (c == 3) return vec3(0.549, 0.600, 0.678);
          if (c == 4) return vec3(0.851, 0.420, 0.263);
          if (c == 5) return vec3(0.898, 0.722, 0.294);
          if (c == 6) return vec3(0.424, 0.722, 0.455);
          if (c == 7) return vec3(0.890, 0.365, 0.365);
          if (c == 8) return vec3(0.310, 0.820, 0.773);
          if (c == 9) return vec3(0.784, 0.486, 0.941);
          if (c == 10) return vec3(0.353, 0.655, 0.910);
          if (c == 11) return vec3(0.788, 0.533, 0.659);
          if (c == 12) return vec3(0.902, 0.616, 0.451);
          return vec3(0.510, 0.769, 0.424);
        }
        vec3 timeColor(float t) {
          float u = clamp(t, 0.0, 1.0) * 7.0;
          if (u < 1.0) return mix(vec3(0.486, 0.431, 1.000), vec3(0.220, 0.596, 1.000), u);
          if (u < 2.0) return mix(vec3(0.220, 0.596, 1.000), vec3(0.133, 0.827, 0.933), u - 1.0);
          if (u < 3.0) return mix(vec3(0.133, 0.827, 0.933), vec3(0.204, 0.827, 0.600), u - 2.0);
          if (u < 4.0) return mix(vec3(0.204, 0.827, 0.600), vec3(0.784, 0.902, 0.290), u - 3.0);
          if (u < 5.0) return mix(vec3(0.784, 0.902, 0.290), vec3(0.984, 0.749, 0.141), u - 4.0);
          if (u < 6.0) return mix(vec3(0.984, 0.749, 0.141), vec3(0.984, 0.443, 0.220), u - 5.0);
          return mix(vec3(0.984, 0.443, 0.220), vec3(1.000, 0.302, 0.553), u - 6.0);
        }

        void main() {
          // Keep Early-Z depth rejection 100% enabled (zero discard!) for blazing 60fps 3D performance
          vec2 q = abs(v_q - 0.5);

          vec3 tex = v_rgb;
          if (v_slot1 >= -0.5) {
            tex = texture(u_t1Tex, vec3(v_uv1, v_slot1)).rgb;
          } else if (v_t0Ok > 0.5) {
            tex = texture(u_t0Tex, vec3(v_uv0, v_layer0)).rgb;
          } else {
            tex = min(vec3(1.0), v_rgb * 1.15 + 0.05);
          }

          vec3 col = tex;
          if (v_hot <= 0.01 && v_twinRole < 0.5) {
            float lum = dot(tex, vec3(0.299, 0.587, 0.114));
            vec3 baseL = mix(tex, vec3(lum * 1.12 + 0.05), 0.38);
            if (u_lens == 1) col = mix(baseL, gearColor(int(v_meta.x + 0.5)), 0.65);
            else if (u_lens == 2) col = mix(baseL, aesColor(v_meta.y), 0.65);
            else if (u_lens == 3) col = mix(baseL, clusterColor(int(v_meta.z + 0.5)), 0.60);
            else if (u_lens == 4) col = mix(baseL, timeColor(v_meta.w), 0.74);
          }

          if (v_fogAmt > 0.05 && v_twinRole < 0.5 && v_hot <= 0.01) {
            float fog = clamp((v_depth - 2.35) / 2.6, 0.0, 0.56) * v_fogAmt;
            col = mix(col, vec3(0.035, 0.052, 0.098), fog);
          }

          float edge = max(q.x, q.y);
          if (v_twinRole > 1.5 && edge > 0.42) {
            col = vec3(1.0, 1.0, 1.0);
          } else if (v_twinRole > 0.5 && edge > 0.41) {
            col = mix(vec3(0.22, 0.84, 0.98), vec3(0.99, 0.78, 0.22), 0.55);
          } else if (v_hot > 0.01 && edge > 0.41) {
            vec3 rim = mix(vec3(0.28, 0.84, 0.96), vec3(1.0, 0.86, 0.42), v_hot);
            col = mix(col, rim, 0.88);
          } else if (v_pxSz >= 13.0 && edge > 0.455) {
            col = mix(col, vec3(0.88, 0.93, 1.0), 0.24);
          }

          outColor = vec4(col, v_alpha);
        }
      `;

      function compile(type, src) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          console.error('WebGL2 shader error:', gl.getShaderInfoLog(s));
          return null;
        }
        return s;
      }
      const vs = compile(gl.VERTEX_SHADER, vsSrc);
      const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      const prog = vs && fs ? gl.createProgram() : null;
      if (prog) {
        gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
      }
      if (prog && gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);

        const qBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, qBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        const strideF = 23;
        const inst = new Float32Array(BIN.n * strideF);
        for (let i = 0; i < BIN.n; i++) {
          const o = i * strideF;
          const po = i * 8;
          inst[o] = BIN.x[i];
          inst[o + 1] = BIN.y[i];
          inst[o + 2] = z3Arr[i];
          inst[o + 3] = BIN.gx[i];
          inst[o + 4] = BIN.gy[i];
          inst[o + 5] = BIN.r[i] / 255;
          inst[o + 6] = BIN.g[i] / 255;
          inst[o + 7] = BIN.b[i] / 255;
          inst[o + 8] = BIN.hue[i] / 255;
          inst[o + 9] = BIN.sat[i] / 255;
          inst[o + 10] = BIN.lum[i] / 255;
          inst[o + 11] = BIN.gear[i];
          inst[o + 12] = BIN.aes[i] / 255;
          inst[o + 13] = BIN.cluster[i];
          inst[o + 14] = calTime[i];
          for (let k = 0; k < 8; k++) inst[o + 15 + k] = BIN.probes[po + k] / 15;
        }
        const iBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, iBuf);
        gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW);
        const B = strideF * 4;
        const bindInst = (loc, sz, off) => {
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, sz, gl.FLOAT, false, B, off * 4);
          gl.vertexAttribDivisor(loc, 1);
        };
        bindInst(1, 3, 0);
        bindInst(2, 2, 3);
        bindInst(3, 3, 5);
        bindInst(4, 3, 8);
        bindInst(5, 4, 11);
        bindInst(6, 4, 15);
        bindInst(7, 4, 19);
        gl.bindVertexArray(null);

        const t0W = tilesMeta ? tilesMeta.t0.width : 2048;
        const t0H = tilesMeta ? tilesMeta.t0.height : 1024;
        const t1W = tilesMeta ? tilesMeta.t1.width : 1280;
        const t1H = tilesMeta ? tilesMeta.t1.height : 1280;
        const makeTexArr = (unit, tw, th, layers) => {
          const tx = gl.createTexture();
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx);
          gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, tw, th, layers);
          gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          return tx;
        };
        const t0Tex = makeTexArr(0, t0W, t0H, T0_CNT);
        const t1Tex = makeTexArr(1, t1W, t1H, T1_SLOTS);

        const u = name => gl.getUniformLocation(prog, name);
        glState = {
          prog, vao, t0Tex, t1Tex, t0W, t0H, t1W, t1H,
          uRes: u('u_res'), uCamPos: u('u_camPos'), uCamR: u('u_camR'), uCamU: u('u_camU'), uCamF: u('u_camF'), uFov: u('u_fov'),
          uModeFrom: u('u_modeFrom'), uModeTo: u('u_modeTo'), uMorphT: u('u_morphT'), uReplay: u('u_replay'),
          uProbe: u('u_probe'), uFocusCl: u('u_focusCl'), uPass: u('u_pass'), uHasHi: u('u_hasHi'), uDimBg: u('u_dimBg'),
          uTwins: u('u_twins'), uLens: u('u_lens'),
          uT0Ready: u('u_t0Ready'), uT1Slot: u('u_t1Slot'), uT0Tex: u('u_t0Tex'), uT1Tex: u('u_t1Tex'),
        };
      }
    }

    function loadWebP(url) {
      return fetch(url).then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.blob();
      }).then(blob => {
        if (typeof createImageBitmap === 'function') return createImageBitmap(blob);
        return new Promise((res, rej) => {
          const im = new Image();
          const u = URL.createObjectURL(blob);
          im.onload = () => { URL.revokeObjectURL(u); res(im); };
          im.onerror = err => { URL.revokeObjectURL(u); rej(err); };
          im.src = u;
        });
      });
    }

    function updateHintBadge() {
      const eng = glState ? 'WebGL2' : 'Canvas';
      const ly = LAYOUTS[modeTo] || LAYOUTS[0];
      const gesture = TOUCH
        ? (ly.is3d ? 'drag to turn · pinch to zoom · tap a photo' : 'drag to pan · pinch to zoom · tap a photo')
        : (ly.is3d ? 'drag to orbit · scroll to fly in · click a photo' : 'drag to pan · scroll to zoom · click a photo');
      if (TOUCH && t0LoadedCnt >= T0_CNT) { hint.textContent = gesture; return; }
      if (t0LoadedCnt < T0_CNT) {
        hint.textContent = `${eng} · ${ly.label} · streaming 25,515 photos (${t0LoadedCnt}/${T0_CNT})…`;
      } else if (t1FetchedCnt === 0) {
        hint.textContent = `${eng} · 25,515 photos · ${ly.label} · ${gesture}`;
      } else {
        hint.textContent = `${eng} · 25,515 photos · ${ly.label} · ${t1FetchedCnt}/${T1_CNT} HD tiles · ${gesture}`;
      }
    }

    function uploadTier1ToSlot(tileIdx, bmp) {
      if (!glState) return;
      let slot = t1Slot[tileIdx];
      if (slot < 0) {
        let bestS = 0, bestStamp = Infinity;
        for (let s = 0; s < T1_SLOTS; s++) {
          if (slotOwner[s] < 0) { bestS = s; break; }
          if (slotStamp[s] < bestStamp) { bestStamp = slotStamp[s]; bestS = s; }
        }
        slot = bestS;
        if (slotOwner[slot] >= 0) t1Slot[slotOwner[slot]] = -1;
        slotOwner[slot] = tileIdx;
        t1Slot[tileIdx] = slot;
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, glState.t1Tex);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, slot, glState.t1W, glState.t1H, 1, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
      }
      slotStamp[slot] = ++lruClock;
    }

    function requestTier1(tileIdx) {
      if (tileIdx < 0 || tileIdx >= T1_CNT) return;
      if (t1Bitmaps[tileIdx]) { uploadTier1ToSlot(tileIdx, t1Bitmaps[tileIdx]); return; }
      if (t1Loading.has(tileIdx) || inFlight >= 4) return;
      t1Loading.add(tileIdx);
      inFlight++;
      loadWebP(`${tilesBase}t1_${String(tileIdx).padStart(2, '0')}.webp`).then(bmp => {
        t1Loading.delete(tileIdx);
        inFlight = Math.max(0, inFlight - 1);
        t1Bitmaps[tileIdx] = bmp;
        t1FetchedCnt++;
        uploadTier1ToSlot(tileIdx, bmp);
        updateHintBadge();
        const activeIdx = pinnedIdx >= 0 ? pinnedIdx : hoverIdx;
        if (activeIdx >= 0) refreshCardThumbs(activeIdx);
        render();
        notifyThumbReady();
        if (dist < 1.85) updateVisibleTier1();
      }).catch(() => {
        t1Loading.delete(tileIdx);
        inFlight = Math.max(0, inFlight - 1);
      });
    }

    for (let s0 = 0; s0 < T0_CNT; s0++) {
      loadWebP(`${tilesBase}t0_${s0}.webp`).then(bmp => {
        t0Bitmaps[s0] = bmp;
        t0Ready[s0] = 1;
        t0LoadedCnt++;
        if (glState) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D_ARRAY, glState.t0Tex);
          gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, s0, glState.t0W, glState.t0H, 1, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
        }
        updateHintBadge();
        const activeIdx = pinnedIdx >= 0 ? pinnedIdx : hoverIdx;
        if (activeIdx >= 0) refreshCardThumbs(activeIdx);
        render();
        notifyThumbReady();
      }).catch(() => {});
    }

    function updateVisibleTier1() {
      if (!tilesMeta || !tilesMeta.t1 || !tilesMeta.t1.bboxes) return;
      if (dist > 1.85) return;
      if (modeTo === 0 || modeTo === 1) {
        const cx = tx / 2.15 + 0.5;
        const cy = ty / 1.95 + 0.5;
        const bbs = tilesMeta.t1.bboxes;
        const hits = [];
        for (let ti = 0; ti < bbs.length; ti++) {
          const [x0, y0, x1, y1] = bbs[ti];
          const d = Math.hypot((x0 + x1) * 0.5 - cx, (y0 + y1) * 0.5 - cy);
          hits.push([d, ti]);
        }
        hits.sort((a, b) => a[0] - b[0]);
        for (let k = 0; k < Math.min(5, hits.length); k++) requestTier1(hits[k][1]);
      } else if (modeTo === 4 && dist < 1.35) {
        const gxC = clamp(Math.floor((tx / 2.65 + 0.5) * BIN.gridCols), 0, BIN.gridCols - 1);
        const gyC = clamp(Math.floor((ty / 1.66 + 0.5) * BIN.gridRows), 0, BIN.gridRows - 1);
        const seen = new Set();
        for (let dr = -14; dr <= 14; dr += 7) {
          for (let dc = -18; dc <= 18; dc += 9) {
            const r = clamp(gyC + dr, 0, BIN.gridRows - 1);
            const c = clamp(gxC + dc, 0, BIN.gridCols - 1);
            const idx = BIN.gridLookup[r * BIN.gridCols + c];
            if (idx >= 0) seen.add(idx >> 10);
          }
        }
        let cnt = 0;
        seen.forEach(ti => { if (cnt < 6) { requestTier1(ti); cnt++; } });
      }
    }

    function drawPhotoAt(ctx, idx, x, y, w, h, reqT1 = true) {
      if (!ctx || idx < 0 || idx >= BIN.n) return false;
      const tile1 = idx >> 10;
      const layer0 = idx >> 13;
      if (t1Bitmaps[tile1]) {
        const cell = idx & 1023;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(t1Bitmaps[tile1], (cell & 31) * 40, (cell >> 5) * 40, 40, 40, x, y, w, h);
        return true;
      }
      if (reqT1) requestTier1(tile1);
      if (t0Bitmaps[layer0]) {
        const cell = idx & 8191;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(t0Bitmaps[layer0], (cell & 127) * 16, (cell >> 7) * 16, 16, 16, x, y, w, h);
        return true;
      }
      ctx.fillStyle = `rgb(${BIN.r[idx]},${BIN.g[idx]},${BIN.b[idx]})`;
      ctx.fillRect(x, y, w, h);
      return false;
    }
    function drawSpecimenThumb(idx, targetCtx = null, sz = 136) {
      const ctx = targetCtx || thumbCanvas.getContext('2d');
      if (!ctx || idx < 0 || idx >= BIN.n) return;
      ctx.clearRect(0, 0, sz, sz);
      drawPhotoAt(ctx, idx, 0, 0, sz, sz, false);
    }
    window.__phThumb = {
      draw(ctx, idx, sz) { drawSpecimenThumb(idx, ctx, sz); requestTier1(idx >> 10); },
      drawAt(ctx, idx, x, y, w, h, reqT1 = true) { return drawPhotoAt(ctx, idx, x, y, w, h, reqT1); },
      request(idx) { if (idx >= 0 && idx < BIN.n) requestTier1(idx >> 10); },
    };

    function refreshCardThumbs(idx) {
      drawSpecimenThumb(idx, thumbCanvas.getContext('2d'), 136);
      if (nnArr) {
        const base = idx * 4;
        for (let k = 0; k < 4; k++) {
          const ni = nnArr[base + k];
          drawSpecimenThumb(ni, twinSlots[k].cv.getContext('2d'), 80);
        }
      }
    }

    function showSpecimenCard(idx, isPinned) {
      const cl = clusters[BIN.cluster[idx]] || clusters[0];
      const hex = `rgb(${BIN.r[idx]},${BIN.g[idx]},${BIN.b[idx]})`;
      const lens = lensLut[BIN.lensId[idx]] || GEAR_NAMES[BIN.gear[idx]];
      const exif = fmtExifExposure(BIN, idx);
      const hub = BIN.hubId[idx] < hubs.length ? hubs[BIN.hubId[idx]].name.split(',')[0] : ((BIN.flags[idx] & 8) ? 'Geotagged' : 'No GPS');
      const fl = BIN.flags[idx];
      const badge = [fl & 1 ? 'Shared' : null, fl & 2 ? 'Viewed' : 'Unopened'].filter(Boolean).join(' · ');
      const mo = MONTHS[clamp(Math.floor(BIN.doy[idx] / 30.5), 0, 11)];
      cardInfo.innerHTML =
        `<div class="oc-top"><span class="oc-dot" style="background:${hex}"></span><span>${esc(cl.name)}</span></div>` +
        `<div class="oc-meta">${esc(lens)}</div>` +
        `<div class="oc-meta">${mo} ${BIN.year[idx]} · ${esc(hub)} · Aes ${(BIN.aes[idx] / 255).toFixed(2)}</div>` +
        `<div class="oc-sub">${esc(exif || badge)}${exif ? ' · ' + badge : ''}</div>`;

      requestTier1(idx >> 10);
      if (nnArr && nnSimArr) {
        twinsWrap.hidden = false;
        const base = idx * 4;
        for (let k = 0; k < 4; k++) {
          const ni = nnArr[base + k];
          const simPct = Math.round((0.65 + (nnSimArr[base + k] / 15) * 0.34) * 100);
          twinSlots[k].idx = ni;
          twinSlots[k].yrSp.textContent = `'${String(BIN.year[ni]).slice(2)}`;
          twinSlots[k].simSp.textContent = `${simPct}%`;
          twinSlots[k].btn.title = `Fly to 512-d visual twin (${MONTHS[clamp(Math.floor(BIN.doy[ni] / 30.5), 0, 11)]} ${BIN.year[ni]}, ${simPct}% CLIP cosine match)`;
          requestTier1(ni >> 10);
        }
      } else {
        twinsWrap.hidden = true;
      }
      refreshCardThumbs(idx);
      card.classList.toggle('pinned', !!isPinned);
      closeBtn.hidden = !isPinned;
      card.hidden = false;
    }

    function renderFallback2D(cam) {
      const ctx = glCanvas.getContext('2d');
      if (!ctx) return;
      const dpr = glCanvas.width / Math.max(1, W);
      ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H);
      const hasHi = activeProbe >= 0 || focusCluster >= 0;
      const gearHex = ['#5894f5', '#f2a649', '#e56f58', '#44cbb8', '#e05263', '#8a93a3'];
      const drawPass = pass => {
        for (let i = 0; i < BIN.n; i++) {
          if (calTime[i] > replayFrac) continue;
          const pos = photoPos3D(i);
          const pr = project3D(pos[0], pos[1], pos[2], cam);
          if (!pr || pr.sx < -20 || pr.sx > W + 20 || pr.sy < -20 || pr.sy > H + 20) continue;
          let hit = false;
          if (activeProbe >= 0) hit = BIN.probes[i * 8 + activeProbe] >= 8;
          else if (focusCluster >= 0) hit = BIN.cluster[i] === focusCluster;
          if (hasHi && ((pass === 0 && hit) || (pass === 1 && !hit))) continue;
          ctx.globalAlpha = (hasHi && pass === 0) ? 0.14 : 0.94;
          const sz = clamp(0.03 * (FOV_SCALE * H * 0.5) / pr.vz, 3.2, 46);
          const l0 = i >> 13;
          if (colorMode === 'rgb' && t0Bitmaps[l0]) {
            const cell = i & 8191;
            ctx.drawImage(t0Bitmaps[l0], (cell & 127) * 16, (cell >> 7) * 16, 16, 16, pr.sx - sz * 0.5, pr.sy - sz * 0.5, sz, sz);
          } else {
            ctx.fillStyle = colorMode === 'gear' ? gearHex[BIN.gear[i]] : (colorMode === 'time' ? timeColorHex(calTime[i]) : `rgb(${BIN.r[i]},${BIN.g[i]},${BIN.b[i]})`);
            ctx.fillRect(pr.sx - sz * 0.5, pr.sy - sz * 0.5, sz, sz);
          }
        }
      };
      drawPass(0);
      if (hasHi) drawPass(1);
      ctx.restore();
    }

    function renderOverlayHUD(cam) {
      const ctx = hudCanvas.getContext('2d');
      if (!ctx) return;
      const T = readTheme(fig);
      const dpr = hudCanvas.width / Math.max(1, W);
      ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H);

      const sm = morphT * morphT * (3 - 2 * morphT);

      // 1. Layout-specific spatial guides & typography
      if (modeTo === 1 && sm > 0.45) {
        const aC = (sm - 0.45) / 0.55;
        contourSegs.forEach((segs, li) => {
          ctx.beginPath();
          for (let i = 0; i < segs.length; i++) {
            const s = segs[i];
            const p0 = project3D((s[0] - 0.5) * 2.15, (s[1] - 0.5) * 1.95, 0, cam);
            const p1 = project3D((s[2] - 0.5) * 2.15, (s[3] - 0.5) * 1.95, 0, cam);
            if (!p0 || !p1) continue;
            ctx.moveTo(p0.sx, p0.sy); ctx.lineTo(p1.sx, p1.sy);
          }
          ctx.strokeStyle = `rgba(148, 182, 232, ${(0.065 + li * 0.032) * aC})`;
          ctx.lineWidth = 0.9;
          ctx.stroke();
        });
      }

      if ((modeTo === 0 || modeTo === 1) && sm > 0.35) {
        const lblFade = clamp((dist - 0.55) / 0.85, 0.06, 1) * clamp((sm - 0.35) / 0.65, 0, 1);
        if (lblFade > 0.08) {
          const cands = clusters.map(cl => {
            const x = (cl.cx - 0.5) * 2.15;
            const y = (cl.cy - 0.5) * 1.95;
            const cz = cl.cz !== undefined ? cl.cz : 0.5;
            const z = modeTo === 0 ? ((cz - 0.5) * 1.38 + (0.20 - (x * x + y * y) * 0.12)) : 0;
            const pr = project3D(x, y, z, cam);
            return { cl, pr };
          }).filter(c => c.pr && c.pr.sx > 42 && c.pr.sx < W - 42 && c.pr.sy > 36 && c.pr.sy < H - 24);
          cands.sort((a, b) => a.pr.vz - b.pr.vz);
          const drawn = [];
          ctx.textAlign = 'center';
          cands.forEach(({ cl, pr }) => {
            const isFoc = focusCluster === cl.id;
            const lbl = W < 540 ? cl.name.split(' & ')[0] : cl.name;
            const fSz = isFoc ? 11.5 : clamp(10.8 - (pr.vz - 2.0) * 0.8, 9.0, 11.2);
            ctx.font = `${isFoc ? 600 : 500} ${fSz.toFixed(1)}px ${T.sans}`;
            const tw = ctx.measureText(lbl).width;
            const bx0 = pr.sx - tw * 0.5 - 5, bx1 = pr.sx + tw * 0.5 + 5, by0 = pr.sy - 9, by1 = pr.sy + 6;
            if (!isFoc && drawn.some(b => bx0 < b[2] && bx1 > b[0] && by0 < b[3] && by1 > b[1])) return;
            drawn.push([bx0, by0, bx1, by1]);
            const depthOp = clamp(1.32 - pr.vz * 0.18, 0.36, 0.96);
            ctx.globalAlpha = isFoc ? 1.0 : (activeProbe >= 0 ? 0.36 * lblFade : depthOp * lblFade);
            ctx.lineWidth = 3.8; ctx.strokeStyle = 'rgba(6, 9, 17, 0.92)'; ctx.strokeText(lbl, pr.sx, pr.sy);
            ctx.fillStyle = isFoc ? '#ffffff' : 'rgba(238, 244, 255, 0.92)'; ctx.fillText(lbl, pr.sx, pr.sy);
          });
          ctx.globalAlpha = 1;
        }
      } else if (modeTo === 2 && sm > 0.5) {
        const aS = (sm - 0.5) * 2;
        ctx.font = `600 10px ${T.mono}`;
        ctx.textAlign = 'center';
        const poleTop = project3D(0, 0.96, 0, cam);
        const poleBot = project3D(0, -0.96, 0, cam);
        ctx.globalAlpha = 0.86 * aS;
        ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(6, 9, 17, 0.92)';
        if (poleTop) {
          const py = clamp(poleTop.sy, 46, H - 24);
          ctx.strokeText('BRIGHT / SCREENSHOTS', poleTop.sx, py);
          ctx.fillStyle = '#e6eeff'; ctx.fillText('BRIGHT / SCREENSHOTS', poleTop.sx, py);
        }
        if (poleBot) {
          const py = clamp(poleBot.sy, 46, H - 14);
          ctx.strokeText('NIGHT / MILKY WAY', poleBot.sx, py);
          ctx.fillStyle = '#8fa8d8'; ctx.fillText('NIGHT / MILKY WAY', poleBot.sx, py);
        }
        const hues = [[0, 'RED', '#f87171'], [60, 'GOLD', '#fbbf24'], [130, 'GREEN', '#4ade80'], [195, 'CYAN', '#38bdf8'], [240, 'BLUE', '#60a5fa'], [300, 'VIOLET', '#c084fc']];
        hues.forEach(([deg, nm, col]) => {
          const rad = (deg * Math.PI) / 180;
          const pr = project3D(Math.cos(rad) * 1.16, 0, Math.sin(rad) * 1.16, cam);
          if (!pr || pr.vz > dist + 0.5) return;
          ctx.fillStyle = col;
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,9,17,0.88)';
          ctx.strokeText(nm, pr.sx, pr.sy); ctx.fillText(nm, pr.sx, pr.sy);
        });
        ctx.globalAlpha = 1;
      } else if (modeTo === 3 && sm > 0.5) {
        const aH = (sm - 0.5) * 2;
        for (let yi = 0; yi < 8; yi++) {
          const yr = 2019 + yi;
          const t = (yi + 0.5) / 8.0;
          const yy = (t - 0.5) * 1.85;
          const col = yearColorHex(yr);
          ctx.beginPath(); let pen = false;
          for (let s = 0; s <= 48; s++) {
            const ang = (s / 48) * Math.PI * 2;
            const pr = project3D(Math.cos(ang) * 0.96, yy, Math.sin(ang) * 0.96, cam);
            if (!pr) { pen = false; continue; }
            if (!pen) { ctx.moveTo(pr.sx, pr.sy); pen = true; } else ctx.lineTo(pr.sx, pr.sy);
          }
          ctx.strokeStyle = col; ctx.globalAlpha = 0.22 * aH; ctx.lineWidth = 1; ctx.stroke();
          const lp = project3D(1.06 * Math.cos(yaw), yy, -1.06 * Math.sin(yaw), cam);
          if (lp && lp.sy > 32 && lp.sy < H - 18) {
            lp.sx = clamp(lp.sx, 8, W - 42);
            ctx.globalAlpha = 0.90 * aH;
            ctx.font = `600 10px ${T.mono}`; ctx.textAlign = 'left';
            ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,9,17,0.92)';
            ctx.strokeText(String(yr), lp.sx + 4, lp.sy + 3);
            ctx.fillStyle = col; ctx.fillText(String(yr), lp.sx + 4, lp.sy + 3);
          }
        }
        ctx.globalAlpha = 1;
      }

      // 2. GLOWING 512-d VISUAL TWIN NEURAL CONSTELLATION ARCS!
      const twins = getActiveTwins();
      const actIdx = twins[0];
      if (actIdx >= 0) {
        const pAct = photoPos3D(actIdx);
        const sAct = project3D(pAct[0], pAct[1], pAct[2], cam);
        if (sAct) {
          for (let k = 1; k <= 4; k++) {
            const ni = twins[k];
            if (ni < 0 || ni >= BIN.n) continue;
            const pN = photoPos3D(ni);
            const sN = project3D(pN[0], pN[1], pN[2], cam);
            if (!sN) continue;
            const mx = (sAct.sx + sN.sx) * 0.5;
            const my = (sAct.sy + sN.sy) * 0.5;
            const dx = sN.sx - sAct.sx, dy = sN.sy - sAct.sy;
            const len = Math.hypot(dx, dy);
            const curveOff = clamp(len * 0.22, 16, 78) * (k % 2 === 0 ? 1 : -1);
            const cx = mx - (dy / Math.max(1, len)) * curveOff;
            const cy = my + (dx / Math.max(1, len)) * curveOff;

            const grad = ctx.createLinearGradient(sAct.sx, sAct.sy, sN.sx, sN.sy);
            grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
            grad.addColorStop(0.45, 'rgba(56, 189, 248, 0.85)');
            grad.addColorStop(1, 'rgba(251, 191, 36, 0.95)');

            ctx.save();
            ctx.beginPath(); ctx.moveTo(sAct.sx, sAct.sy); ctx.quadraticCurveTo(cx, cy, sN.sx, sN.sy);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)'; ctx.lineWidth = 5.5; ctx.stroke();
            ctx.strokeStyle = grad; ctx.lineWidth = 1.65; ctx.stroke();

            const pt = (pulseT * 0.65 + k * 0.23) % 1;
            const omt = 1 - pt;
            const bx = omt * omt * sAct.sx + 2 * omt * pt * cx + pt * pt * sN.sx;
            const by = omt * omt * sAct.sy + 2 * omt * pt * cy + pt * pt * sN.sy;
            ctx.beginPath(); ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff'; ctx.fill();

            if (nnSimArr && len > 28) {
              const simPct = Math.round((0.65 + (nnSimArr[actIdx * 4 + (k - 1)] / 15) * 0.34) * 100);
              const tag = `${simPct}% · '${String(BIN.year[ni]).slice(2)}`;
              ctx.font = `600 10px ${T.mono}`;
              ctx.textAlign = 'left';
              ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6, 9, 17, 0.94)';
              ctx.strokeText(tag, sN.sx + 13, sN.sy + 3);
              ctx.fillStyle = '#fde68a';
              ctx.fillText(tag, sN.sx + 13, sN.sy + 3);
            }
            ctx.restore();
          }
        }
      }
      ctx.restore();
    }

    function render() {
      const cam = getCamBasis();
      if (glState) {
        gl.viewport(0, 0, glCanvas.width, glCanvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);

        gl.useProgram(glState.prog);
        gl.bindVertexArray(glState.vao);
        gl.uniform1i(glState.uT0Tex, 0);
        gl.uniform1i(glState.uT1Tex, 1);
        gl.uniform2f(glState.uRes, W, H);
        gl.uniform3f(glState.uCamPos, cam.px, cam.py, cam.pz);
        gl.uniform3f(glState.uCamR, cam.rx, cam.ry, cam.rz);
        gl.uniform3f(glState.uCamU, cam.ux, cam.uy, cam.uz);
        gl.uniform3f(glState.uCamF, cam.fx, cam.fy, cam.fz);
        gl.uniform1f(glState.uFov, FOV_SCALE);
        gl.uniform1i(glState.uModeFrom, modeFrom);
        gl.uniform1i(glState.uModeTo, modeTo);
        gl.uniform1f(glState.uMorphT, morphT);
        gl.uniform1f(glState.uReplay, replayFrac);
        gl.uniform1i(glState.uProbe, activeProbe);
        gl.uniform1i(glState.uFocusCl, focusCluster);
        gl.uniform1iv(glState.uTwins, getActiveTwins());
        const lensMap = { rgb: 0, gear: 1, aes: 2, cluster: 3, time: 4 };
        gl.uniform1i(glState.uLens, lensMap[colorMode] || 0);
        gl.uniform1iv(glState.uT0Ready, t0Ready);
        gl.uniform1iv(glState.uT1Slot, t1Slot);

        const dimBg = (activeProbe >= 0 || focusCluster >= 0) ? 1 : 0;
        const hasHi = (dimBg || hoverIdx >= 0 || pinnedIdx >= 0) ? 1 : 0;
        gl.uniform1i(glState.uDimBg, dimBg);
        gl.uniform1i(glState.uHasHi, hasHi);

        gl.depthMask(!dimBg);
        gl.uniform1i(glState.uPass, 0);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, BIN.n);

        if (hasHi) {
          gl.depthMask(true);
          gl.uniform1i(glState.uPass, 1);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, BIN.n);
        }
        gl.depthMask(true);
        gl.bindVertexArray(null);
      } else {
        renderFallback2D(cam);
      }
      renderOverlayHUD(cam);
    }

    function kick() {
      if (raf) return;
      lastT = performance.now();
      const step = now => {
        const dt = clamp((now - lastT) / 1000, 0, 0.05);
        lastT = now;
        pulseT = (pulseT + dt) % 1000;
        let active = false;

        if (morphT < 1.0) {
          morphT = Math.min(1.0, morphT + dt * 1.25);
          if (morphT >= 1.0) modeFrom = modeTo;
          active = true;
        }
        const k = Math.min(1, dt * 6.8);
        if (
          Math.abs(tTx - tx) > 0.0008 || Math.abs(tTy - ty) > 0.0008 || Math.abs(tTz - tz) > 0.0008 ||
          Math.abs(tYaw - yaw) > 0.0008 || Math.abs(tPitch - pitch) > 0.0008 || Math.abs(tDist - dist) > 0.002
        ) {
          tx += (tTx - tx) * k; ty += (tTy - ty) * k; tz += (tTz - tz) * k;
          yaw += (tYaw - yaw) * k; pitch += (tPitch - pitch) * k; dist += (tDist - dist) * k;
          active = true;
        }
        if (touring && tourStops.length && isVisible) {
          tourTimer += dt;
          tYaw += dt * 0.14;
          active = true;
          if (tourTimer >= 4.8) {
            tourTimer = 0;
            tourIdx = (tourIdx + 1) % tourStops.length;
            applyTourStop(tourIdx);
          }
        }
        if (playing) {
          replayFrac = Math.min(1, replayFrac + dt * 0.14);
          active = true;
          updateReadout();
          if (replayFrac >= 1) {
            playing = false;
            replayBtn.setAttribute('aria-pressed', 'false');
            replayBtn.textContent = '⏱ Replay';
          }
        }
        updateVisibleTier1();
        render();
        if (active) raf = requestAnimationFrame(step);
        else raf = 0;
      };
      raf = requestAnimationFrame(step);
    }

    function setLayout(id) {
      if (id === modeTo) return;
      stopTour();
      modeFrom = modeTo;
      modeTo = id;
      morphT = reducedMotion ? 1.0 : 0.0;
      if (reducedMotion) modeFrom = modeTo;
      Object.entries(layoutBtns).forEach(([k, b]) => b.setAttribute('aria-pressed', String(Number(k) === id)));
      const ly = LAYOUTS[id];
      tTx = 0; tTy = 0; tTz = 0;
      tYaw = ly.yaw; tPitch = ly.pitch; tDist = ly.dist;
      updateHintBadge();
      kick();
      updateReadout();
    }

    function setLens(m) {
      colorMode = m;
      ['rgb', 'time', 'gear', 'aes', 'cluster'].forEach(k => ui.btns[k].setAttribute('aria-pressed', String(k === m)));
      render();
      updateReadout();
    }

    function syncProbeBtns() {
      probeBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === activeProbe)));
    }
    function toggleProbe(pi) {
      stopTour();
      activeProbe = activeProbe === pi ? -1 : pi;
      focusCluster = -1;
      syncProbeBtns();
      if (activeProbe >= 0) {
        let sx = 0, sy = 0, sz = 0, cnt = 0;
        for (let i = 0; i < BIN.n; i++) {
          if (BIN.probes[i * 8 + activeProbe] >= 9) {
            const p = photoPos3D(i);
            sx += p[0]; sy += p[1]; sz += p[2]; cnt++;
          }
        }
        if (cnt > 0) {
          tTx = sx / cnt; tTy = sy / cnt; tTz = sz / cnt;
          tDist = LAYOUTS[modeTo].is3d ? 1.45 : 1.15;
        }
      }
      kick();
      updateReadout();
    }

    function toggleReplay() {
      stopTour();
      if (reducedMotion) { replayFrac = 1; render(); return; }
      if (playing) {
        playing = false; replayBtn.setAttribute('aria-pressed', 'false'); replayBtn.textContent = '⏱ Replay';
      } else {
        if (replayFrac >= 0.99) replayFrac = 0.01;
        playing = true; replayBtn.setAttribute('aria-pressed', 'true'); replayBtn.textContent = '❚❚ Pause';
        kick();
      }
      updateReadout();
    }

    function twinFramingDist(idx, pos, mode) {
      if (!nnArr) return LAYOUTS[mode].is3d ? 1.18 : 0.92;
      const base = idx * 4;
      let maxD = 0;
      for (let k = 1; k < 4; k++) {
        const np = layoutPosRaw(nnArr[base + k], mode);
        const d = Math.hypot(np[0] - pos[0], np[1] - pos[1], np[2] - pos[2]);
        if (d > maxD) maxD = d;
      }
      return clamp((LAYOUTS[mode].is3d ? 0.98 : 0.84) + Math.min(maxD, 0.95) * 0.95, 0.98, 1.92);
    }

    function applyTourStop(idx) {
      const st = tourStops[idx];
      if (!st) return;
      if (modeTo !== 0) {
        modeFrom = modeTo; modeTo = 0; morphT = 0.0;
        Object.entries(layoutBtns).forEach(([k, b]) => b.setAttribute('aria-pressed', String(Number(k) === 0)));
      }
      activeProbe = st.probe !== undefined ? st.probe : -1;
      focusCluster = -1;
      syncProbeBtns();
      const pos = layoutPosRaw(st.idx, 0);
      tTx = pos[0]; tTy = pos[1]; tTz = pos[2];
      tYaw = (idx * 0.72) - 0.5;
      tPitch = 0.22 + (idx % 2) * 0.14;
      tDist = twinFramingDist(st.idx, pos, 0);
      pinnedIdx = st.idx; hoverIdx = -1;
      showSpecimenCard(st.idx, true);
      tourBanner.innerHTML =
        `<div class="tb-step">GUIDED 3D TOUR · STOP ${idx + 1} / ${tourStops.length}</div>` +
        `<div class="tb-title">${esc(st.title)}</div>` +
        `<div class="tb-desc">${esc(st.desc)}</div>`;
      tourBanner.hidden = false;
      updateHintBadge();
      updateReadout();
      kick();
    }

    function stopTour() {
      if (!touring) return;
      touring = false;
      tourBtn.setAttribute('aria-pressed', 'false');
      tourBtn.textContent = '▶ Fly Tour';
      tourBanner.hidden = true;
    }

    function toggleTour() {
      if (touring) { stopTour(); return; }
      if (!tourStops.length) return;
      touring = true; tourIdx = 0; tourTimer = 0;
      tourBtn.setAttribute('aria-pressed', 'true');
      tourBtn.textContent = '❚❚ Stop Tour';
      applyTourStop(0);
    }

    function flyToPhoto(idx, pin = true) {
      stopTour();
      const pos = photoPos3D(idx);
      tTx = pos[0]; tTy = pos[1]; tTz = pos[2];
      tDist = twinFramingDist(idx, pos, modeTo);
      if (pin) {
        pinnedIdx = idx; hoverIdx = -1;
        showSpecimenCard(idx, true);
      }
      kick();
      updateReadout();
    }

    function jumpRandomTwin() {
      stopTour();
      const pool = tourStops.length ? tourStops.map(s => s.idx) : [];
      let best = Math.floor(Math.random() * BIN.n);
      for (let tries = 0; tries < 40; tries++) {
        const cand = Math.floor(Math.random() * BIN.n);
        if (BIN.aes[cand] > 140 && nnArr && nnSimArr && nnSimArr[cand * 4 + 1] >= 8) {
          const n1 = nnArr[cand * 4 + 1];
          if (BIN.year[n1] !== BIN.year[cand]) { best = cand; break; }
          best = cand;
        }
      }
      if (pool.length && Math.random() < 0.3) best = pool[Math.floor(Math.random() * pool.length)];
      flyToPhoto(best, true);
    }

    function flyCluster(cid) {
      stopTour();
      focusCluster = cid;
      activeProbe = -1;
      syncProbeBtns();
      if (modeTo !== 0 && modeTo !== 1) setLayout(0);
      const cl = clusters[cid];
      if (cl) {
        const x = (cl.cx - 0.5) * 2.15;
        const y = (cl.cy - 0.5) * 1.95;
        const cz = cl.cz !== undefined ? cl.cz : 0.5;
        const z = modeTo === 0 ? ((cz - 0.5) * 1.38 + (0.20 - (x * x + y * y) * 0.12)) : 0;
        tTx = x; tTy = y; tTz = z;
        tDist = 1.05;
      }
      kick();
      updateReadout();
    }

    function resetView() {
      stopTour();
      activeProbe = -1; focusCluster = -1; pinnedIdx = -1; hoverIdx = -1;
      playing = false; replayFrac = 1.0;
      replayBtn.setAttribute('aria-pressed', 'false'); replayBtn.textContent = '⏱ Replay';
      card.hidden = true; card.classList.remove('pinned'); closeBtn.hidden = true;
      syncProbeBtns();
      const ly = LAYOUTS[modeTo];
      tTx = 0; tTy = 0; tTz = 0; tYaw = ly.yaw; tPitch = ly.pitch; tDist = ly.dist;
      kick();
      updateReadout();
    }

    function findNearestPhoto(mx, my) {
      const cam = getCamBasis();
      if (modeTo === 4 && morphT > 0.95 && Math.abs(yaw) < 0.05 && Math.abs(pitch) < 0.05) {
        const ndcX = (mx / W) * 2 - 1;
        const ndcY = 1 - (my / H) * 2;
        const wx = cam.px + (ndcX * cam.aspect / FOV_SCALE) * cam.pz;
        const wy = cam.py + (ndcY / FOV_SCALE) * cam.pz;
        const gx = wx / 2.65 + 0.5;
        const gy = wy / 1.66 + 0.5;
        if (gx < 0 || gx > 1 || gy < 0 || gy > 1) return -1;
        const c = clamp(Math.floor(gx * BIN.gridCols), 0, BIN.gridCols - 1);
        const r = clamp(Math.floor(gy * BIN.gridRows), 0, BIN.gridRows - 1);
        return BIN.gridLookup[r * BIN.gridCols + c];
      }
      let best = -1, bestScore = 1e9;
      const hitRad = 15;
      const hitRadSq = hitRad * hitRad;
      const fx = cam.fx, fy = cam.fy, fz = cam.fz;
      const rx = cam.rx, ry = cam.ry, rz = cam.rz;
      const ux = cam.ux, uy = cam.uy, uz = cam.uz;
      const cpx = cam.px, cpy = cam.py, cpz = cam.pz;
      const sxMul = (FOV_SCALE / cam.aspect) * W * 0.5;
      const syMul = FOV_SCALE * H * 0.5;
      const hw = W * 0.5, hh = H * 0.5;
      const sm = morphT * morphT * (3 - 2 * morphT);

      for (let i = 0; i < BIN.n; i++) {
        if (calTime[i] > replayFrac) continue;
        if (activeProbe >= 0 && BIN.probes[i * 8 + activeProbe] < 8) continue;
        if (focusCluster >= 0 && BIN.cluster[i] !== focusCluster) continue;
        const p = sm >= 0.999 ? layoutPosRaw(i, modeTo) : photoPos3D(i);
        const dx = p[0] - cpx, dy = p[1] - cpy, dz = p[2] - cpz;
        const vz = dx * fx + dy * fy + dz * fz;
        if (vz <= 0.08) continue;
        const invZ = 1 / vz;
        const sx = hw + (dx * rx + dy * ry + dz * rz) * invZ * sxMul;
        const ddx = sx - mx;
        if (ddx > hitRad || ddx < -hitRad) continue;
        const sy = hh - (dx * ux + dy * uy + dz * uz) * invZ * syMul;
        const ddy = sy - my;
        if (ddy > hitRad || ddy < -hitRad) continue;
        const d2 = ddx * ddx + ddy * ddy;
        if (d2 < hitRadSq) {
          const score = d2 + vz * 14.0;
          if (score < bestScore) { bestScore = score; best = i; }
        }
      }
      return best;
    }

    function clearPin() {
      stopTour();
      pinnedIdx = -1; hoverIdx = -1;
      card.hidden = true; card.classList.remove('pinned'); closeBtn.hidden = true;
      updateReadout();
      kick();
    }

    function panBy(dx, dy) {
      const cam = getCamBasis();
      const panScale = (dist / (FOV_SCALE * H * 0.5));
      tx -= (dx * cam.rx - dy * cam.ux) * panScale;
      ty -= (dx * cam.ry - dy * cam.uy) * panScale;
      tz -= (dx * cam.rz - dy * cam.uz) * panScale;
      tx = clamp(tx, -1.6, 1.6); ty = clamp(ty, -1.3, 1.3); tz = clamp(tz, -1.2, 1.2);
      tTx = tx; tTy = ty; tTz = tz;
    }

    let dragging = false, moved = false, panDrag = false, lx = 0, ly = 0;
    const pinched = addPinch(wrap, (scale, dx, dy) => {
      stopTour();
      dist = tDist = clamp(dist / scale, 0.16, 4.6);
      panBy(dx, dy);
      updateVisibleTier1();
      render();
    });
    wrap.addEventListener('pointerdown', e => {
      if (pinched() || e.target.closest('button') || e.target.closest('.ph-obs-card')) return;
      stopTour();
      dragging = true; moved = false;
      panDrag = !LAYOUTS[modeTo].is3d || e.shiftKey || e.button === 2;
      lx = e.clientX; ly = e.clientY;
      wrap.setPointerCapture(e.pointerId);
    });
    wrap.addEventListener('contextmenu', e => e.preventDefault());
    wrap.addEventListener('pointermove', e => {
      if (pinched()) return;
      const rect = glCanvas.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      if (dragging) {
        const dx = e.clientX - lx, dy = e.clientY - ly;
        if (Math.hypot(dx, dy) > 2) moved = true;
        lx = e.clientX; ly = e.clientY;
        if (panDrag) {
          panBy(dx, dy);
        } else {
          yaw -= dx * 0.0075;
          pitch = clamp(pitch + dy * 0.0075, -1.38, 1.38);
          tYaw = yaw; tPitch = pitch;
        }
        updateVisibleTier1();
        render();
        return;
      }
      const best = findNearestPhoto(mx, my);
      if (best !== hoverIdx) {
        hoverIdx = best;
        if (best >= 0) {
          showSpecimenCard(best, pinnedIdx === best);
          kick();
        } else if (pinnedIdx >= 0) {
          showSpecimenCard(pinnedIdx, true);
        } else {
          card.hidden = true;
        }
        render();
      }
    });
    wrap.addEventListener('pointerup', e => {
      if (!dragging) return;
      dragging = false;
      if (!moved && !pinched()) {
        const rect = glCanvas.getBoundingClientRect();
        const best = findNearestPhoto(e.clientX - rect.left, e.clientY - rect.top);
        if (best >= 0) {
          pinnedIdx = best;
          showSpecimenCard(best, true);
          kick();
        }
      }
    });
    wrap.addEventListener('pointercancel', () => { dragging = false; });
    wrap.addEventListener('dblclick', e => {
      if (e.target.closest('button') || e.target.closest('.ph-obs-card')) return;
      const rect = glCanvas.getBoundingClientRect();
      const best = findNearestPhoto(e.clientX - rect.left, e.clientY - rect.top);
      if (best >= 0) flyToPhoto(best, true);
    });
    wrap.addEventListener('pointerleave', () => {
      if (!dragging && hoverIdx >= 0) {
        hoverIdx = -1;
        if (pinnedIdx >= 0) showSpecimenCard(pinnedIdx, true);
        else card.hidden = true;
        render();
      }
    });
    wrap.addEventListener('wheel', e => {
      if (Math.abs(e.deltaY) < 2) return;
      e.preventDefault();
      stopTour();
      const factor = e.deltaY > 0 ? 1.18 : 0.84;
      const nextDist = clamp(tDist * factor, 0.16, 4.6);
      if (!LAYOUTS[modeTo].is3d && nextDist < tDist) {
        const rect = glCanvas.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / W) * 2 - 1;
        const ndcY = 1 - ((e.clientY - rect.top) / H) * 2;
        const cam = getCamBasis();
        const wx = cam.px + (ndcX * cam.aspect / FOV_SCALE) * cam.pz;
        const wy = cam.py + (ndcY / FOV_SCALE) * cam.pz;
        tTx = clamp(lerp(tTx, wx, 0.22), -1.4, 1.4);
        tTy = clamp(lerp(tTy, wy, 0.22), -1.1, 1.1);
      }
      tDist = nextDist;
      kick();
    }, { passive: false });

    function resize() {
      W = stageW(wrap);
      H = W < 520 ? Math.round(clamp(W * 0.92, 300, 410)) : Math.round(clamp(W * 0.64, 380, 535));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      [glCanvas, hudCanvas].forEach(cv => {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
        cv.style.width = `${W}px`;
        cv.style.height = `${H}px`;
      });
      render();
    }

    function updateReadout() {
      const ly = LAYOUTS[modeTo];
      if (activeProbe >= 0) {
        const pr = E.probes[activeProbe];
        let hits = 0;
        for (let i = 0; i < BIN.n; i++) if (BIN.probes[i * 8 + activeProbe] >= 8) hits++;
        ui.readout.innerHTML = `<span><strong>CLIP Query:</strong> “${esc(pr.prompt)}”</span><span><span class="teal">${fmtInt(hits)} matching photos</span> surging forward across 512-d space</span>`;
      } else if (focusCluster >= 0) {
        const cl = clusters[focusCluster];
        ui.readout.innerHTML = `<span><strong>${esc(cl.name)}</strong> · ${fmtInt(cl.count)} photos · <span class="amber">${cl.ded_pct}% dedicated</span> · aesthetic ${cl.avg_aes.toFixed(2)}${swatchesHtml(cl.pal)}</span><span>Top Vision tags: ${esc(cl.top_tags.map(t => zhT(t)).join(window.zhT ? '、' : ', '))}</span>`;
      } else if (pinnedIdx >= 0 && nnArr) {
        const cl = clusters[BIN.cluster[pinnedIdx]] || clusters[0];
        ui.readout.innerHTML = `<span><strong>512-d Visual Twin Web</strong> · ${esc(cl.name)} (${BIN.year[pinnedIdx]}) linked to its 4 matches</span><span>${TAP} any twin thumbnail to fly across latent space</span>`;
      } else if (modeTo === 2) {
        ui.readout.innerHTML = `<span><strong>3D Color Sphere</strong> · Angle = Hue · Height = Luminance · Radius = Saturation</span><span>Vivid full-frame landscapes form the outer shell; screenshots collect inside</span>`;
      } else if (modeTo === 3) {
        ui.readout.innerHTML = `<span><strong>3D Time Helix (2019–2026)</strong> · 8 orbital year loops · outer halo = dedicated cameras, inner core = iPhone</span><span>${TAP} any photo to trace 512-d visual twins across years</span>`;
      } else if (modeTo === 4) {
        ui.readout.innerHTML = `<span><strong>${BIN.gridCols} × ${BIN.gridRows} Photo Wall</strong> · All ${fmtInt(BIN.n)} real photographs unpacked via KD-partition</span><span>${TOUCH ? 'Pinch' : 'Scroll'} to zoom into 40px tiles · ${TAP.toLowerCase()} any photo for 512-d twins</span>`;
      } else if (playing) {
        const yr = Math.round(2019 + replayFrac * 7.9);
        ui.readout.innerHTML = `<span><strong>Chronological CLIP Rain</strong> · Through <strong>${yr}</strong></span><span>512-d CLIP ViT-B/32 · 3D orthogonal latent space</span>`;
      } else {
        ui.readout.innerHTML = `<span><strong>${ly.label}</strong> · All ${fmtInt(E.n_embedded)} real photos · <span class="amber">${E.ded_nn_purity}% dedicated</span> / <span class="blue">${E.iph_nn_purity}% iPhone</span> 5-NN purity</span><span>${TAP} any photo for its 4 matches · <strong>r = ${E.clip_vs_apple_r.toFixed(2)}</strong> vs Apple AI</span>`;
      }
    }

    observeWidth(wrap, resize);
    resize();
    updateHintBadge();
    updateReadout();

    return {
      act(cmd) {
        if (/^(lens|mode|probe|cluster)-|^(toggle-mosaic|replay)$/.test(cmd)) clearPin();
        if (cmd === 'lens-rgb') setLens('rgb');
        else if (cmd === 'lens-time') setLens('time');
        else if (cmd === 'lens-gear') setLens('gear');
        else if (cmd === 'lens-aes') setLens('aes');
        else if (cmd === 'lens-cluster') setLens('cluster');
        else if (cmd === 'mode-galaxy') setLayout(0);
        else if (cmd === 'mode-atlas') setLayout(1);
        else if (cmd === 'mode-sphere') setLayout(2);
        else if (cmd === 'mode-helix') setLayout(3);
        else if (cmd === 'toggle-mosaic') setLayout(modeTo === 4 ? 0 : 4);
        else if (cmd === 'fly-tour') toggleTour();
        else if (cmd === 'random-twin') jumpRandomTwin();
        else if (cmd === 'probe-milkyway') { activeProbe = -1; toggleProbe(0); }
        else if (cmd === 'probe-basketball') { activeProbe = -1; toggleProbe(3); }
        else if (cmd === 'probe-screenshot') { activeProbe = -1; toggleProbe(6); }
        else if (cmd === 'probe-desert') { activeProbe = -1; toggleProbe(2); }
        else if (cmd === 'cluster-overlooks') flyCluster(3);
        else if (cmd === 'cluster-screenshots') flyCluster(5);
        else if (cmd.startsWith('cluster-')) flyCluster(Number(cmd.slice(8)));
        else if (cmd === 'replay') { replayFrac = 0.01; playing = false; toggleReplay(); }
      },
      _debugMode(id, yawO, pitchO, distO) {
        stopTour();
        modeFrom = modeTo = id; morphT = 1.0;
        Object.entries(layoutBtns).forEach(([k, b]) => b.setAttribute('aria-pressed', String(Number(k) === id)));
        const ly = LAYOUTS[id];
        tx = tTx = 0; ty = tTy = 0; tz = tTz = 0;
        yaw = tYaw = yawO !== undefined ? yawO : ly.yaw;
        pitch = tPitch = pitchO !== undefined ? pitchO : ly.pitch;
        dist = tDist = distO !== undefined ? distO : ly.dist;
        updateHintBadge(); updateVisibleTier1(); render(); updateReadout();
      },
      _debugZoom(nx, ny, nz) {
        stopTour();
        tx = tTx = (nx - 0.5) * 2.15; ty = tTy = (ny - 0.5) * 1.95; tz = tTz = 0;
        dist = tDist = clamp(2.4 / Math.max(1, nz), 0.25, 2.5);
        updateVisibleTier1(); render();
      },
      _debugMosaic(on) {
        this._debugMode(on ? 4 : 0);
      },
      _debugPin(idx) {
        stopTour();
        pinnedIdx = idx; hoverIdx = -1;
        const pos = photoPos3D(idx);
        tx = tTx = pos[0]; ty = tTy = pos[1]; tz = tTz = pos[2];
        dist = tDist = 0.85;
        showSpecimenCard(idx, true);
        updateVisibleTier1(); render(); updateReadout();
      },
    };
  }

  /* =========================================================================
     FIGURE 3: Manovich Phototrails (Organic Streamgraph + 25,515-Frame Movie
               Barcode & 360° Polar HSV Color Wheel)
     ========================================================================= */
  function buildTimeline(fig, D, BIN) {
    const ms = D.timeline.months;
    let bottomView = 'barcode'; // 'barcode' | 'wheel'
    let wheelFilter = 'all'; // 'all' | 'ded' | 'iph' | 'scr'
    let rewound = false, rewindT = 0, raf = 0;
    let hoverIdx = ms.findIndex(m => m.ym === '2024-02');
    let brush = null;
    let wheelHover = null;

    const ui = makeShell(fig, [], [
      { id: 'rewind', label: '↺ Rewind +31d Bug', pressed: false, onClick: toggleRewind },
    ]);

    ui.legend.innerHTML = '';
    const seg = makeSegmented([
      ['barcode', 'Movie Barcode'],
      ['wheel', 'Polar Color Wheel'],
    ], 'barcode', setBottom, 'Color timeline view');
    ui.legend.append(seg.el, makeInlineDots([
      ['blue', 'iPhone'],
      ['amber', 'Sony'],
      ['red', 'Canon/Nikon'],
      ['teal', 'DJI'],
    ]));

    const wfBtns = {};
    [['all', 'All 25,515'], ['ded', 'Dedicated (sat 0.308)'], ['iph', 'iPhone (sat 0.255)'], ['scr', 'Screenshots (sat 0.146)']].forEach(([k, lbl]) => {
      const b = h('button', '', lbl);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(k === wheelFilter));
      b.addEventListener('click', () => { wheelFilter = k; wheelHover = null; syncSub(); drawBottom(); });
      ui.sub.appendChild(b);
      wfBtns[k] = b;
    });
    function syncSub() {
      ui.sub.hidden = bottomView !== 'wheel';
      Object.entries(wfBtns).forEach(([k, b]) => b.setAttribute('aria-pressed', String(k === wheelFilter)));
    }
    function setBottom(v) {
      bottomView = v;
      seg.set(v);
      syncSub();
      drawBottom();
    }
    function toggleRewind() {
      rewound = !rewound;
      ui.btns.rewind.setAttribute('aria-pressed', String(rewound));
      if (reducedMotion) { rewindT = rewound ? 1 : 0; drawTop(); updateReadout(); return; }
      const target = rewound ? 1 : 0;
      const anim = () => {
        rewindT += (target - rewindT) * 0.16;
        if (Math.abs(target - rewindT) < 0.006) { rewindT = target; drawTop(); updateReadout(); raf = 0; return; }
        drawTop();
        raf = requestAnimationFrame(anim);
      };
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(anim);
    }

    // Group photo indices by month (0..95) sorted by luminance so the Filmstrip Loupe is O(1)!
    const monthPhotos = Array.from({ length: ms.length }, () => []);
    if (BIN) {
      for (let i = 0; i < BIN.n; i++) {
        const yOff = BIN.year[i] - 2019;
        if (yOff < 0 || yOff > 7) continue;
        const mIdx = clamp(yOff * 12 + Math.floor(BIN.doy[i] / 30.5), 0, ms.length - 1);
        monthPhotos[mIdx].push(i);
      }
      monthPhotos.forEach(arr => arr.sort((a, b) => BIN.lum[a] - BIN.lum[b]));
    }

    // Pre-build 250x92 offscreen Movie Barcode image once (zero recompute on hover!)
    const BC_COLS = 250, BC_ROWS = 90;
    const bcOff = document.createElement('canvas');
    bcOff.width = BC_COLS; bcOff.height = BC_ROWS;
    if (BIN) {
      const octx = bcOff.getContext('2d');
      const imgD = octx.createImageData(BC_COLS, BC_ROWS);
      const px = imgD.data;
      for (let c = 0; c < BC_COLS; c++) {
        const i0 = Math.floor((c * BIN.n) / BC_COLS);
        const i1 = Math.floor(((c + 1) * BIN.n) / BC_COLS);
        const colArr = [];
        for (let i = i0; i < i1; i++) colArr.push(BIN.chronoOrder[i]);
        colArr.sort((a, b) => BIN.lum[a] - BIN.lum[b]);
        const m = Math.max(1, colArr.length);
        for (let r = 0; r < BC_ROWS; r++) {
          const idx = colArr[Math.min(m - 1, Math.floor((r * m) / BC_ROWS))];
          const o = (r * BC_COLS + c) * 4;
          px[o] = BIN.r[idx]; px[o + 1] = BIN.g[idx]; px[o + 2] = BIN.b[idx]; px[o + 3] = 255;
        }
      }
      octx.putImageData(imgD, 0, 0);
    }

    const topHost = h('div');
    const botHost = h('div');
    botHost.style.marginTop = '0.32rem';
    // Compact live 4-photo Real Filmstrip Strip right below Movie Barcode!
    const stripEl = h('div', 'ph-filmstrip');
    const stripLbl = h('span', 'fs-lbl', '');
    const stripThumbs = h('div', 'fs-thumbs');
    const stripCvs = Array.from({ length: 4 }, () => {
      const c = document.createElement('canvas');
      c.width = 76; c.height = 76; c.setAttribute('aria-hidden', 'true');
      stripThumbs.appendChild(c);
      return c;
    });
    const stripMeta = h('span', 'fs-meta', '');
    stripEl.append(stripLbl, stripThumbs, stripMeta);
    ui.stage.append(topHost, botHost, stripEl);

    let lastStripIdxs = [];
    function refreshFilmstrip() {
      stripEl.hidden = bottomView !== 'barcode';
      if (bottomView !== 'barcode') return;
      const mi = clamp(hoverIdx, 0, ms.length - 1);
      const m = ms[mi];
      const pool = monthPhotos[mi];
      stripLbl.textContent = `${fmtYM(m.ym)} ·`;
      const picks = [];
      if (pool && pool.length) {
        [0.14, 0.38, 0.64, 0.88].forEach(q => {
          picks.push(pool[Math.min(pool.length - 1, Math.floor(q * pool.length))]);
        });
      }
      lastStripIdxs = picks;
      stripCvs.forEach((cv, k) => {
        const ctx = cv.getContext('2d');
        ctx.clearRect(0, 0, 76, 76);
        if (picks[k] !== undefined && window.__phThumb) {
          window.__phThumb.draw(ctx, picks[k], 76);
        } else {
          ctx.fillStyle = (m.pal && m.pal[k]) || '#303846';
          ctx.fillRect(0, 0, 76, 76);
        }
      });
      stripMeta.textContent = `4 real frames (dark → bright) · sat ${m.sat.toFixed(2)}`;
    }
    onThumbReady(() => {
      if (bottomView === 'barcode' && lastStripIdxs.length) {
        stripCvs.forEach((cv, k) => {
          if (lastStripIdxs[k] !== undefined && window.__phThumb) window.__phThumb.draw(cv.getContext('2d'), lastStripIdxs[k], 76);
        });
      }
    });

    // Precompute smooth adjusted series when rewinding the 4 Sony A7 IV +31d batches
    const SHIFT_PAIRS = [
      [ms.findIndex(m => m.ym === '2024-02'), ms.findIndex(m => m.ym === '2024-01'), 1644],
      [ms.findIndex(m => m.ym === '2023-09'), ms.findIndex(m => m.ym === '2023-08'), 163],
      [ms.findIndex(m => m.ym === '2023-11'), ms.findIndex(m => m.ym === '2023-10'), 24],
      [ms.findIndex(m => m.ym === '2023-10'), ms.findIndex(m => m.ym === '2023-09'), 17],
    ];

    function monthSeries(t) {
      const arr = ms.map(m => ({ ...m }));
      SHIFT_PAIRS.forEach(([fromI, toI, cnt]) => {
        if (fromI >= 0 && toI >= 0) {
          const delta = Math.round(cnt * t);
          arr[fromI].sony = Math.max(0, arr[fromI].sony - delta);
          arr[fromI].total = Math.max(0, arr[fromI].total - delta);
          arr[toI].sony += delta;
          arr[toI].total += delta;
        }
      });
      return arr;
    }

    // Listen on the host: every redraw replaces the SVG, which would end a drag begun on it.
    let monthAt = () => 0, spanFrom = -1;
    topHost.addEventListener('pointerdown', e => {
      if (!e.target.closest('.hit')) return;
      spanFrom = monthAt(e); brush = null; hoverIdx = spanFrom;
      topHost.setPointerCapture(e.pointerId);
      drawTop(); drawBottom(); updateReadout();
    });
    topHost.addEventListener('pointermove', e => {
      const i = monthAt(e);
      if (spanFrom >= 0) {
        if (i === hoverIdx) return;
        brush = i !== spanFrom ? [spanFrom, i] : null; hoverIdx = i; drawTop(); updateReadout();
      } else if (!brush && i !== hoverIdx && e.target.closest('.hit')) {
        hoverIdx = i; drawTop(); drawBottom(); updateReadout();
      }
    });
    ['pointerup', 'pointercancel'].forEach(t => topHost.addEventListener(t, () => { spanFrom = -1; }));
    topHost.addEventListener('dblclick', () => { brush = null; drawTop(); updateReadout(); });

    function drawTop() {
      const w = stageW(topHost);
      const compact = w < 520;
      const T = readTheme(fig);
      const padL = compact ? 30 : 38, padR = 8, topY = 16, ph = 114, botY = 18;
      const pw = w - padL - padR, H = topY + ph + botY;
      const series = monthSeries(rewindT);
      const maxTot = 2350;
      const step = pw / (series.length - 1);

      const svg = el('svg', { class: 'ph-chart brushable', viewBox: `0 0 ${w} ${H}`, role: 'img', 'aria-label': '96-month stacked camera streamgraph with interactive time-travel rewind' });

      [0, 1000, 2000].forEach(v => {
        const y = topY + ph - (v / maxTot) * ph;
        svg.appendChild(el('line', { x1: padL, x2: padL + pw, y1: y, y2: y, class: v === 0 ? 'axis' : 'grid' }));
        svg.appendChild(el('text', { x: padL - 5, y: y + 3.5, 'text-anchor': 'end', class: 'small mono' }, v === 0 ? '0' : `${v / 1000}k`));
      });

      series.forEach((m, i) => {
        if (m.ym.endsWith('-01')) {
          const x = padL + i * step;
          svg.appendChild(el('line', { x1: x, x2: x, y1: topY, y2: topY + ph, class: 'grid' }));
          svg.appendChild(el('text', { x: x + 2, y: topY + ph + 13, class: 'small mono' }, m.ym.slice(0, 4)));
        }
      });

      if (brush) {
        const [a, b] = brush[0] <= brush[1] ? brush : [brush[1], brush[0]];
        const bx0 = padL + a * step, bx1 = padL + b * step;
        svg.appendChild(el('rect', { x: bx0, y: topY, width: Math.max(4, bx1 - bx0), height: ph, class: 'brush-band' }));
        svg.appendChild(el('line', { x1: bx0, x2: bx0, y1: topY, y2: topY + ph, class: 'brush-edge' }));
        svg.appendChild(el('line', { x1: bx1, x2: bx1, y1: topY, y2: topY + ph, class: 'brush-edge' }));
      }

      const layers = [
        { k: 'iphone', col: T.blue },
        { k: 'sony', col: T.amber },
        { k: 'canon_nikon', col: T.red },
        { k: 'drone', col: T.teal },
      ];
      const base = new Array(series.length).fill(0);
      layers.forEach(ly => {
        const topPts = [], botPts = [];
        series.forEach((m, i) => {
          const x = padL + i * step;
          const y0 = topY + ph - (base[i] / maxTot) * ph;
          const y1 = topY + ph - ((base[i] + (m[ly.k] || 0)) / maxTot) * ph;
          topPts.push([x, y1]);
          botPts.push([x, y0]);
          base[i] += (m[ly.k] || 0);
        });
        let d = `M${topPts[0][0].toFixed(1)},${topPts[0][1].toFixed(1)}`;
        for (let i = 1; i < topPts.length; i++) {
          const mx = (topPts[i - 1][0] + topPts[i][0]) * 0.5;
          d += ` C${mx.toFixed(1)},${topPts[i - 1][1].toFixed(1)} ${mx.toFixed(1)},${topPts[i][1].toFixed(1)} ${topPts[i][0].toFixed(1)},${topPts[i][1].toFixed(1)}`;
        }
        d += ` L${botPts[botPts.length - 1][0].toFixed(1)},${botPts[botPts.length - 1][1].toFixed(1)}`;
        for (let i = botPts.length - 2; i >= 0; i--) {
          const mx = (botPts[i + 1][0] + botPts[i][0]) * 0.5;
          d += ` C${mx.toFixed(1)},${botPts[i + 1][1].toFixed(1)} ${mx.toFixed(1)},${botPts[i][1].toFixed(1)} ${botPts[i][0].toFixed(1)},${botPts[i][1].toFixed(1)}`;
        }
        d += ' Z';
        svg.appendChild(el('path', { d, fill: ly.col, opacity: '0.84', stroke: ly.col, 'stroke-width': '0.6' }));
      });

      const iFeb = ms.findIndex(m => m.ym === '2024-02');
      const iJan = ms.findIndex(m => m.ym === '2024-01');
      if (iFeb >= 0) {
        const curX = padL + lerp(iFeb, iJan, rewindT) * step;
        const dotY = topY + ph - (series[rewound ? iJan : iFeb].total / maxTot) * ph;
        svg.appendChild(el('circle', { cx: curX, cy: dotY, r: 3.8, fill: rewound ? T.teal : T.red, stroke: T.bg, 'stroke-width': '1.5' }));
        const callTxt = compact
          ? (rewound ? 'Rewound: 2,166 Chile → Jan 24' : '1,644 Chile shots +31d → Feb 24')
          : (rewound ? 'Rewound: 2,166 Chile frames back in Jan 2024' : '1,644 Chile Sony shots stamped +31d ahead (Feb 2024)');
        svg.appendChild(el('text', {
          x: compact ? padL + pw - 2 : Math.min(padL + pw - 2, curX - 8),
          y: topY + 9, 'text-anchor': 'end', class: `${rewound ? 'teal' : 'red'} mono halo`, style: 'font-size:10px;',
        }, callTxt));
      }

      if (!brush && hoverIdx >= 0) {
        const cx = padL + hoverIdx * step;
        svg.appendChild(el('line', { x1: cx, x2: cx, y1: topY, y2: topY + ph, class: 'cursor' }));
      }

      const hit = el('rect', { x: padL, y: topY, width: pw, height: ph, class: 'hit' });
      monthAt = e => {
        const r = svg.getBoundingClientRect();
        return clamp(Math.round(((e.clientX - r.left) * (w / r.width) - padL) / step), 0, ms.length - 1);
      };
      svg.appendChild(hit);

      topHost.innerHTML = '';
      topHost.appendChild(svg);
    }

    function drawBottom() {
      const w = stageW(botHost);
      const compact = w < 520;
      const padL = compact ? 30 : 38, padR = 8;
      botHost.innerHTML = '';

      if (bottomView === 'barcode') {
        const pw = w - padL - padR;
        const H = 82;
        const wrap = h('div');
        const lbl = h('div', '', '');
        lbl.style.cssText = `margin-left:${padL}px;margin-bottom:3px;font:500 10px/1 var(--mono);color:var(--fg-3);`;
        lbl.textContent = compact
          ? `ALL ${fmtInt(BIN.n)} PHOTO PIXELS · DRAG TO SCRUB`
          : `ALL ${fmtInt(BIN.n)} INDIVIDUAL PHOTO PIXELS · MONTH × LUMINANCE · ${TOUCH ? 'DRAG' : 'HOVER'} TO SCRUB FILMSTRIP`;
        const canvas = document.createElement('canvas');
        labelCanvas(canvas, `Color barcode of all ${fmtInt(BIN.n)} photos, ordered by month from 2019 to 2026 and by brightness from top to bottom`);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(pw * dpr);
        canvas.height = Math.round(H * dpr);
        canvas.style.cssText = `display:block;margin-left:${padL}px;width:${pw}px;height:${H}px;border-radius:6px;border:1px solid var(--line-2);cursor:crosshair;touch-action:pan-y;`;

        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bcOff, 0, 0, pw, H);

        // Glowing synced scrub hairline
        const curFrac = (hoverIdx + 0.5) / ms.length;
        const lx = curFrac * pw;
        ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, H); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, H); ctx.stroke();

        const scrubMove = e => {
          const r = canvas.getBoundingClientRect();
          const f = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 0.999);
          const mi = Math.floor(f * ms.length);
          if (mi !== hoverIdx) {
            hoverIdx = mi; brush = null;
            drawTop(); drawBottom(); updateReadout();
          }
        };
        canvas.addEventListener('pointermove', scrubMove);
        canvas.addEventListener('click', scrubMove);

        wrap.append(lbl, canvas);
        botHost.appendChild(wrap);
        refreshFilmstrip();
      } else {
        stripEl.hidden = true;
        // Interactive Obsidian 360° Polar HSV Color Wheel (ALL 25,515 stars + live real-photo hover card!)
        const wrap = h('div', 'ph-obs-wrap');
        wrap.style.cursor = 'crosshair';
        const H = clamp(Math.round(w * 0.42), 252, 306);
        const canvas = document.createElement('canvas');
        labelCanvas(canvas, `Polar color wheel of ${({ all: 'all', ded: 'dedicated-camera', iph: 'iPhone', scr: 'screenshot' })[wheelFilter]} photos: angle is hue, distance from the center is saturation, and a dashed ring marks the mean`);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(H * dpr);
        canvas.style.cssText = `display:block;width:${w}px;height:${H}px;`;
        const mini = createMiniCard('');

        const cx = w * 0.5, cy = H * 0.54, rad = Math.min(w * 0.40, (H - 46) * 0.44);
        const matchPts = [];
        for (let i = 0; i < BIN.n; i++) {
          const g = BIN.gear[i];
          const isDed = g === 1 || g === 2 || g === 3;
          if (wheelFilter === 'ded' && !isDed) continue;
          if (wheelFilter === 'iph' && g !== 0) continue;
          if (wheelFilter === 'scr' && g !== 4) continue;
          matchPts.push(i);
        }

        function paintWheel() {
          const ctx = canvas.getContext('2d');
          ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, H);
          [0.25, 0.5, 0.75, 1.0].forEach(f => {
            ctx.beginPath(); ctx.arc(cx, cy, rad * f, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1; ctx.stroke();
          });
          for (let a = 0; a < 360; a += 4) {
            const r0 = (a * Math.PI) / 180, r1 = ((a + 5) * Math.PI) / 180;
            ctx.beginPath(); ctx.arc(cx, cy, rad + 4.5, r0, r1);
            ctx.strokeStyle = `hsl(${a}, 76%, 56%)`; ctx.lineWidth = 2.6; ctx.stroke();
          }
          if (wheelHover !== null) {
            const hAng = (BIN.hue[wheelHover] / 255) * Math.PI * 2;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, rad + 3, hAng - 0.14, hAng + 0.14); ctx.closePath();
            ctx.fillStyle = `rgba(${BIN.r[wheelHover]},${BIN.g[wheelHover]},${BIN.b[wheelHover]},0.18)`; ctx.fill();
          }

          let satSum = 0;
          for (let k = 0; k < matchPts.length; k++) {
            const i = matchPts[k];
            const ang = (BIN.hue[i] / 255) * Math.PI * 2;
            const sr = Math.pow(BIN.sat[i] / 255, 0.78) * rad;
            const px = cx + Math.cos(ang) * sr;
            const py = cy + Math.sin(ang) * sr;
            ctx.fillStyle = `rgba(${Math.min(255, BIN.r[i] + 18)},${Math.min(255, BIN.g[i] + 18)},${Math.min(255, BIN.b[i] + 18)},0.58)`;
            ctx.fillRect(px - 0.8, py - 0.8, 1.65, 1.65);
            satSum += BIN.sat[i] / 255;
          }
          const meanS = matchPts.length ? satSum / matchPts.length : 0.27;
          const mR = Math.pow(meanS, 0.78) * rad;
          ctx.beginPath(); ctx.setLineDash([4, 3]);
          ctx.arc(cx, cy, mR, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.stroke();
          ctx.setLineDash([]);

          if (wheelHover !== null) {
            const ang = (BIN.hue[wheelHover] / 255) * Math.PI * 2;
            const sr = Math.pow(BIN.sat[wheelHover] / 255, 0.78) * rad;
            const px = cx + Math.cos(ang) * sr, py = cy + Math.sin(ang) * sr;
            ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2);
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
          }

          ctx.font = `600 10px ${readTheme(fig).mono}`;
          ctx.fillStyle = 'rgba(240,244,250,0.88)';
          ctx.textAlign = 'left';
          ctx.fillText(fitText(ctx, w - 24, `PHOTOTRAILS POLAR WHEEL · ${fmtInt(matchPts.length)} PHOTOS · MEAN SAT ${meanS.toFixed(3)}`, `${fmtInt(matchPts.length)} PHOTOS · MEAN SAT ${meanS.toFixed(3)}`), 12, 18);
          ctx.fillStyle = 'rgba(182, 206, 245, 0.72)';
          ctx.fillText(TOUCH ? 'Tap a dot to see its thumbnail' : fitText(ctx, w - 24, 'Hover anywhere on the color wheel to see a thumbnail', 'Hover a dot to see its thumbnail'), 12, 31);
          ctx.restore();
        }

        const pickWheel = e => {
          const r = canvas.getBoundingClientRect();
          const mx = e.clientX - r.left, my = e.clientY - r.top;
          const distC = Math.hypot(mx - cx, my - cy);
          if (distC > rad + 16) return;
          let best = -1, bd = 26;
          // Stride cleanly across up to 25k points (fast ~0.6ms!)
          const step = matchPts.length > 6000 ? 3 : 1;
          for (let k = 0; k < matchPts.length; k += step) {
            const i = matchPts[k];
            const ang = (BIN.hue[i] / 255) * Math.PI * 2;
            const sr = Math.pow(BIN.sat[i] / 255, 0.78) * rad;
            const d = Math.hypot(mx - (cx + Math.cos(ang) * sr), my - (cy + Math.sin(ang) * sr));
            if (d < bd) { bd = d; best = i; }
          }
          if (best >= 0 && best !== wheelHover) {
            wheelHover = best;
            const hueDeg = Math.round((BIN.hue[best] / 255) * 360);
            const satV = (BIN.sat[best] / 255).toFixed(2);
            const mo = MONTHS[clamp(Math.floor(BIN.doy[best] / 30.5), 0, 11)];
            mini.show(BIN, D, best, `Hue ${hueDeg}° · Sat ${satV}`, `${mo} ${BIN.year[best]} · ${GEAR_NAMES[BIN.gear[best]]}`, fmtExifExposure(BIN, best) || `Aes ${(BIN.aes[best] / 255).toFixed(2)}`);
            paintWheel();
          }
        };
        canvas.addEventListener('pointermove', pickWheel);
        canvas.addEventListener('click', pickWheel);

        paintWheel();
        wrap.append(canvas, mini.el);
        botHost.appendChild(wrap);
      }
    }

    function updateReadout() {
      const series = monthSeries(rewindT);
      if (brush) {
        const [a, b] = brush[0] <= brush[1] ? brush : [brush[1], brush[0]];
        const sl = series.slice(a, b + 1);
        const tot = sl.reduce((s, x) => s + x.total, 0);
        const iph = sl.reduce((s, x) => s + x.iphone, 0);
        const ded = sl.reduce((s, x) => s + x.sony + x.canon_nikon + x.drone, 0);
        ui.readout.innerHTML = `<span><strong>${fmtYM(ms[a].ym)} – ${fmtYM(ms[b].ym)}</strong> (${sl.length} mo) · ${fmtInt(tot)} assets (<span class="blue">${fmtInt(iph)} iPhone</span> · <span class="amber">${fmtInt(ded)} dedicated</span>)</span><span>${TOUCH ? 'tap' : 'double-click'} to clear span</span>`;
      } else {
        const m = series[hoverIdx] || series[0];
        const ded = m.sony + m.canon_nikon + m.drone;
        const hubStr = m.ym === '2024-02' && !rewound ? 'Chile Sony A7 IV (+31d bug) + NYC' : (m.top_hub || (m.ym === '2019-02' ? 'Architecture & Travel' : 'Mixed'));
        ui.readout.innerHTML = `<span><strong>${fmtYM(m.ym)}</strong> · ${fmtInt(m.total)} assets (<span class="blue">${fmtInt(m.iphone)} iPhone</span> · <span class="amber">${fmtInt(ded)} dedicated</span>) · ${esc(hubStr)}</span><span>sat ${m.sat.toFixed(2)}${swatchesHtml(m.pal)}</span>`;
      }
    }

    observeWidth(ui.stage, () => { drawTop(); drawBottom(); });
    drawTop(); drawBottom(); updateReadout();

    return {
      act(cmd) {
        if (cmd === 'span-chile-bug') { if (!rewound) toggleRewind(); hoverIdx = ms.findIndex(m => m.ym === '2024-01'); drawTop(); drawBottom(); updateReadout(); }
        else if (cmd === 'view-wheel-ded') { wheelFilter = 'ded'; setBottom('wheel'); }
        else if (cmd === 'view-wheel-iph') { wheelFilter = 'iph'; setBottom('wheel'); }
        else if (cmd === 'month-2019-08') { brush = null; hoverIdx = ms.findIndex(m => m.ym === '2019-08'); drawTop(); drawBottom(); updateReadout(); }
        else if (cmd === 'month-2020-08') { brush = null; hoverIdx = ms.findIndex(m => m.ym === '2020-08'); drawTop(); drawBottom(); updateReadout(); }
      },
    };
  }

  /* =========================================================================
     FIGURE 4: Time-Colored High-Res Vector World Map & Dark 3D Globe
               (Natural Earth 1:50m coastlines + 51 US states + ALL 17,151 GPS points!)
     ========================================================================= */
  function buildAtlas(fig, D, BIN, GEO, WORLD) {
    const A = D.atlas;
    const hubs = A.hubs;
    const legs = A.legs;
    const yearsMeta = A.years || [];
    const visitedUS = new Set((A.stats && A.stats.us_states) || []);

    let mapMode = 'map';     // 'map' (2D Web Mercator default) | 'globe' (3D Obsidian Globe)
    let showArcs = true;
    let showBlind = false;
    let selYear = 0;         // 0 = All 2019–2026, or 2019..2026
    let selRegion = 'world';
    let selHub = -1;
    let replayFrac = 1.0, playing = false;
    let hoverIdx = -1, pinnedIdx = -1;

    // Region jump presets (smooth fly-to on BOTH 2D Web Mercator AND 3D Globe!)
    const REGIONS = [
      { id: 'world', label: 'World', lon: -8, lat: 18, zoom: 1.0, yaw: 1.35, pitch: 0.34, gZoom: 1.0 },
      { id: 'us', label: 'United States', lon: -96.5, lat: 38.8, zoom: 4.4, yaw: 1.68, pitch: 0.65, gZoom: 1.85 },
      { id: 'china', label: 'China & Tibet', lon: 105.5, lat: 35.5, zoom: 4.5, yaw: -1.84, pitch: 0.58, gZoom: 1.85 },
      { id: 'chile', label: 'Chile & Patagonia', lon: -70.5, lat: -38.5, zoom: 3.85, yaw: 1.23, pitch: -0.64, gZoom: 1.78 },
      { id: 'norway', label: 'Norway', lon: 9.0, lat: 61.5, zoom: 10.2, yaw: -0.16, pitch: 0.96, gZoom: 2.35 },
      { id: 'tanzania', label: 'Tanzania', lon: 35.8, lat: -3.2, zoom: 9.5, yaw: -0.62, pitch: -0.05, gZoom: 2.35 },
    ];

    // Precompute silky radial-gradient glow sprites across the 16 temporal color buckets
    const glowSprites = Array.from({ length: 16 }, (_, bi) => {
      const c = document.createElement('canvas');
      c.width = 28; c.height = 28;
      const gctx = c.getContext('2d');
      const [rr, gg, bb] = timeColorRGB((bi + 0.5) / 16);
      const gr = gctx.createRadialGradient(14, 14, 0.5, 14, 14, 14);
      gr.addColorStop(0, `rgba(${rr},${gg},${bb},0.50)`);
      gr.addColorStop(0.36, `rgba(${rr},${gg},${bb},0.17)`);
      gr.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
      gctx.fillStyle = gr;
      gctx.fillRect(0, 0, 28, 28);
      return c;
    });

    // Precompute true 3D spherical geodesic arcs for both 2D Mercator (antimeridian-safe!) & 3D Globe
    const arcCurves = legs.filter(l => l.mi >= 320).map(l => {
      const a = ll2xyz(l.la1, l.lo1, 1), b = ll2xyz(l.la2, l.lo2, 1);
      const omega = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -0.9999, 0.9999));
      const sinO = Math.max(1e-4, Math.sin(omega)), steps = 32;
      const lift = clamp(0.032 + (omega / Math.PI) * 0.10, 0.035, 0.135);
      const pts3d = new Float32Array((steps + 1) * 3);
      const pts2d = new Float32Array((steps + 1) * 2);
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const wa = Math.sin((1 - t) * omega) / sinO, wb = Math.sin(t * omega) / sinO;
        const ux = a[0] * wa + b[0] * wb, uy = a[1] * wa + b[1] * wb, uz = a[2] * wa + b[2] * wb;
        const R = 1.0 + Math.sin(t * Math.PI) * lift;
        pts3d[s * 3] = ux * R; pts3d[s * 3 + 1] = uy * R; pts3d[s * 3 + 2] = uz * R;
        const lat = Math.asin(clamp(uy, -1, 1)) * 180 / Math.PI;
        const lon = Math.atan2(ux, uz) * 180 / Math.PI;
        pts2d[s * 2] = mercX(lon); pts2d[s * 2 + 1] = mercY(lat);
      }
      const yr = Number(l.date.slice(0, 4));
      const day = l.day !== undefined ? l.day : Math.round((yr - 2018 + 0.5) * 365.25);
      const tf = dayToTimeFrac(day);
      const rgb = timeColorRGB(tf);
      return { leg: l, yr, day, tf, rgb, steps: steps + 1, pts3d, pts2d };
    });

    // Spatial hash in Mercator space for instant O(1) hover across all 17,151 GPS datapoints
    const G_COLS = 96, G_ROWS = 64;
    const geoBuckets = Array.from({ length: G_COLS * G_ROWS }, () => []);
    if (GEO) {
      for (let i = 0; i < GEO.n; i++) {
        const gx = clamp(Math.floor(GEO.mx[i] * G_COLS), 0, G_COLS - 1);
        const gy = clamp(Math.floor(GEO.my[i] * G_ROWS), 0, G_ROWS - 1);
        geoBuckets[gy * G_COLS + gx].push(i);
      }
    }

    // Build unified compact shell with segmented switcher + Time Spectrum Legend
    const ui = makeShell(fig, [], [
      { id: 'arcs', label: 'Flight Arcs', pressed: true, onClick: () => { showArcs = !showArcs; ui.btns.arcs.setAttribute('aria-pressed', String(showArcs)); render(); } },
      { id: 'play', label: '▶ Replay 2019–26', cls: 'run', pressed: false, onClick: togglePlay },
      { id: 'blind', label: 'GPS Blind Spot', pressed: false, onClick: () => { showBlind = !showBlind; ui.btns.blind.setAttribute('aria-pressed', String(showBlind)); render(); updateReadout(); } },
      { id: 'rst', label: '↺ Reset', onClick: resetAll },
    ]);

    ui.legend.innerHTML = '';
    const mapSeg = makeSegmented([['map', 'World Map'], ['globe', '3D Globe']], 'map', setMapMode, 'Map projection');
    const tLeg = h('span', 'ph-time-legend');
    tLeg.append(
      document.createTextNode('2019'),
      h('span', 'ph-time-grad'),
      document.createTextNode('2026'),
    );
    ui.legend.append(mapSeg.el, tLeg);

    // Region preset strip
    ui.sub.hidden = false;
    ui.sub.appendChild(h('span', 'ph-sublbl', 'Jump to:'));
    const regionBtns = {};
    REGIONS.forEach(rg => {
      const b = h('button', '', rg.label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(rg.id === selRegion));
      b.addEventListener('click', () => flyRegion(rg.id));
      ui.sub.appendChild(b);
      regionBtns[rg.id] = b;
    });

    // Full-width dark obsidian cartographic stage (shared seamlessly by 2D Web Mercator & 3D Globe!)
    const mapWrap = h('div', 'ph-obs-wrap ph-map-wrap');
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Time-colored high-resolution world map and 3D globe displaying all 17,151 geotagged photos and videos from 2019 to 2026');
    const hud = h('div', 'ph-obs-hud');
    const bPlus = h('button', '', '+'); bPlus.type = 'button'; bPlus.title = 'Zoom in'; bPlus.setAttribute('aria-label', 'Zoom in');
    const bMinus = h('button', '', '−'); bMinus.type = 'button'; bMinus.title = 'Zoom out'; bMinus.setAttribute('aria-label', 'Zoom out');
    const bRst = h('button', '', '↺'); bRst.type = 'button'; bRst.title = 'Reset view'; bRst.setAttribute('aria-label', 'Reset view');
    hud.append(bPlus, bMinus, bRst);

    const card = h('div', 'ph-obs-card');
    card.hidden = true;
    const cardThumb = document.createElement('canvas');
    cardThumb.className = 'oc-thumb'; cardThumb.setAttribute('aria-hidden', 'true'); cardThumb.width = 136; cardThumb.height = 136;
    const cardInfo = h('div', 'oc-info');
    const cardClose = h('button', 'oc-close', '×');
    cardClose.type = 'button'; cardClose.title = 'Unpin point'; cardClose.setAttribute('aria-label', 'Unpin point'); cardClose.hidden = true;
    cardClose.addEventListener('click', e => {
      e.stopPropagation();
      pinnedIdx = -1; card.classList.remove('pinned'); cardClose.hidden = true; card.hidden = true; render();
    });
    card.append(cardThumb, cardInfo, cardClose);

    const MAP_GESTURE = TOUCH ? 'two fingers to pan and zoom · tap a dot' : 'drag to pan · scroll to zoom · click dot to pin';
    const hint = h('span', 'ph-obs-hint', `All ${GEO ? fmtInt(GEO.n) : '17,151'} GPS points · ${MAP_GESTURE}`);
    const scaleBadge = h('div', 'ph-map-scale');
    const scaleBar = h('span', 'ms-bar');
    const scaleLbl = h('span', '', '');
    scaleBadge.append(scaleBar, scaleLbl);
    mapWrap.append(canvas, hud, card, hint, scaleBadge);
    ui.stage.appendChild(mapWrap);

    // Interactive Time-Color Year Filter Strip + Chronological Scrubber
    const yearStrip = h('div', 'ph-year-strip');
    yearStrip.appendChild(h('div', 'ph-year-spectrum'));
    const yearRow = h('div', 'ph-year-row');
    const yearBtns = {};
    const makeYearBtn = (yr, label, cnt, dotCss) => {
      const b = h('button', 'ph-year-btn');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(selYear === yr));
      const top = h('span', 'ytop');
      if (dotCss) {
        const d = h('span', 'ydot');
        d.style.background = dotCss;
        top.appendChild(d);
      }
      top.appendChild(document.createTextNode(label));
      b.appendChild(top);
      if (cnt !== null) {
        const cTxt = cnt >= 1000 ? `${(cnt / 1000).toFixed(1)}k` : String(cnt);
        b.appendChild(h('span', 'ycnt', cTxt));
      }
      b.addEventListener('click', () => {
        selYear = (selYear === yr && yr !== 0) ? 0 : yr;
        if (selYear > 0 && replayFrac < 0.99) {
          playing = false; replayFrac = 1.0; scrub.value = '100';
          ui.btns.play.setAttribute('aria-pressed', 'false'); ui.btns.play.textContent = '▶ Replay 2019–26';
        }
        syncYearBtns();
        render();
        updateReadout();
      });
      yearRow.appendChild(b);
      yearBtns[yr] = b;
    };
    makeYearBtn(0, 'All', GEO ? GEO.n : A.stats.gps_count, 'linear-gradient(135deg,#7c6eff,#22d3ee,#fbbf24,#ff4d8d)');
    yearsMeta.forEach(ym => makeYearBtn(ym.year, String(ym.year), ym.count, yearColorHex(ym.year)));
    yearStrip.appendChild(yearRow);

    const scrubRow = h('div', 'ph-scrub-row');
    const scrubLbl = h('span', '', `2019–2026 · ${fmtInt(A.stats.total_miles)} mi (98.1% to Moon)`);
    const scrub = h('input');
    scrub.type = 'range'; scrub.min = '0'; scrub.max = '100'; scrub.value = '100';
    scrub.setAttribute('aria-label', 'Scrub chronological travel timeline from 2019 to 2026');
    scrub.addEventListener('input', () => {
      playing = false; ui.btns.play.setAttribute('aria-pressed', 'false'); ui.btns.play.textContent = '▶ Replay 2019–26';
      replayFrac = Number(scrub.value) / 100;
      if (selYear > 0 && replayFrac < 0.99) { selYear = 0; syncYearBtns(); }
      render(); updateReadout();
    });
    scrubRow.append(scrubLbl, scrub);
    ui.extra.append(yearStrip, scrubRow);

    // Camera state for both 2D Mercator and 3D Globe
    let W = 820, H = 460;
    let camMx = mercX(-8), camMy = mercY(18), zoom = 1.0;
    let tCamMx = camMx, tCamMy = camMy, tZoom = zoom;
    let gYaw = 1.35, gPitch = 0.34, gZoom = 1.0;
    let tgYaw = gYaw, tgPitch = gPitch, tgZoom = gZoom;
    let raf = 0, lastT = 0;
    let cellHits = new Uint8Array(1);

    function syncRegionBtns() {
      Object.entries(regionBtns).forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === selRegion)));
    }
    function syncYearBtns() {
      Object.entries(yearBtns).forEach(([yr, b]) => b.setAttribute('aria-pressed', String(Number(yr) === selYear)));
    }
    function cutoffDay() {
      return replayFrac >= 0.999 ? 65535 : Math.round(TIME_DAY_MIN + replayFrac * (TIME_DAY_MAX - TIME_DAY_MIN));
    }

    function mercScaleW() { return W * 1.04 * zoom; }
    function mercToScreen(mx, my) {
      const sw = mercScaleW();
      return [W * 0.5 + (mx - camMx) * sw, H * 0.5 + (my - camMy) * sw];
    }
    function screenToMerc(sx, sy) {
      const sw = mercScaleW();
      return [camMx + (sx - W * 0.5) / sw, camMy + (sy - H * 0.5) / sw];
    }

    function globeProj(x, y, z) {
      const cy = Math.cos(gYaw), sy = Math.sin(gYaw);
      const cp = Math.cos(gPitch), sp = Math.sin(gPitch);
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;
      const R = Math.min(W, H) * 0.415 * gZoom;
      return { sx: W * 0.5 + x1 * R, sy: H * 0.515 - y2 * R, z: z2, rx: x1, ry: y2, R };
    }

    // Landmark labels (clean hierarchy at World vs Regional zoom)
    const WORLD_LANDMARKS = [
      { name: 'Norway', sub: "'19", lat: 61.8, lon: 7.5, minZ: 0.9, maxZ: 50 },
      { name: 'Tanzania', sub: "'19", lat: -3.2, lon: 35.8, minZ: 0.9, maxZ: 50 },
      { name: 'Patagonia', sub: "'24", lat: -51.0, lon: -73.0, minZ: 0.9, maxZ: 50 },
      { name: 'Atacama', sub: "'24", lat: -22.9, lon: -68.2, minZ: 0.9, maxZ: 50 },
      { name: 'Eastern Tibet', sub: "'21", lat: 29.5, lon: 98.5, minZ: 0.9, maxZ: 50, align: 'right' },
      { name: 'Mohe 53°N', sub: "'20", lat: 53.3, lon: 122.5, minZ: 0.9, maxZ: 50 },
      { name: 'Guangdong', sub: '', lat: 23.1, lon: 113.3, minZ: 0.9, maxZ: 50 },
      { name: 'Boston · NYC', sub: '', lat: 41.5, lon: -72.5, minZ: 0.9, maxZ: 3.4 },
      { name: 'California', sub: '', lat: 35.5, lon: -119.5, minZ: 0.9, maxZ: 3.4 },
      { name: 'Badlands', sub: "'26", lat: 44.1, lon: -103.2, minZ: 2.4, maxZ: 50 },
      { name: 'Sedona & Grand Canyon', sub: "'25", lat: 35.3, lon: -111.7, minZ: 2.4, maxZ: 50 },
      { name: 'Utah Canyons', sub: "'21", lat: 38.3, lon: -110.8, minZ: 3.2, maxZ: 50 },
      { name: 'Lake Tahoe', sub: '', lat: 38.9, lon: -120.0, minZ: 3.4, maxZ: 50 },
      { name: 'Santa Barbara', sub: '', lat: 34.4, lon: -119.8, minZ: 3.2, maxZ: 50 },
      { name: 'Boston', sub: '', lat: 42.36, lon: -71.06, minZ: 3.4, maxZ: 50 },
      { name: 'New York', sub: '', lat: 40.73, lon: -73.99, minZ: 3.4, maxZ: 50 },
      { name: 'Washington, D.C.', sub: '', lat: 38.9, lon: -77.04, minZ: 3.4, maxZ: 50 },
      { name: 'Florida Keys', sub: "'23", lat: 25.5, lon: -80.8, minZ: 2.6, maxZ: 50 },
      { name: 'Montréal', sub: '', lat: 45.5, lon: -73.6, minZ: 3.0, maxZ: 50 },
      { name: 'Texas', sub: "'26", lat: 31.2, lon: -96.5, minZ: 2.8, maxZ: 50 },
      { name: 'White Mountains', sub: '', lat: 44.3, lon: -71.3, minZ: 5.5, maxZ: 50 },
      { name: 'Qinghai & Gansu', sub: "'20", lat: 38.5, lon: 97.0, minZ: 2.6, maxZ: 50 },
      { name: 'Chengdu', sub: '', lat: 30.7, lon: 104.1, minZ: 2.8, maxZ: 50 },
      { name: 'Guilin', sub: "'20", lat: 25.3, lon: 110.3, minZ: 3.2, maxZ: 50 },
      { name: 'Shanghai', sub: '', lat: 31.2, lon: 121.4, minZ: 2.8, maxZ: 50 },
      { name: 'Santiago', sub: "'24", lat: -33.4, lon: -70.6, minZ: 2.8, maxZ: 50 },
      { name: 'Doha', sub: "'19", lat: 25.3, lon: 51.6, minZ: 2.0, maxZ: 50 },
    ];

    function updateScaleBar() {
      if (mapMode === 'globe') {
        scaleBar.style.width = '0px';
        scaleBar.style.display = 'none';
        scaleLbl.textContent = `114.75° lat span · 3D Globe (${gZoom.toFixed(1)}×)`;
        return;
      }
      scaleBar.style.display = 'inline-block';
      const latCenter = clamp(invMercY(camMy), -70, 70);
      const miPerPx = (24901 * Math.cos(latCenter * Math.PI / 180)) / Math.max(1, mercScaleW());
      const niceSteps = [2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 3000];
      let chosen = 1000;
      for (const st of niceSteps) {
        const px = st / miPerPx;
        if (px >= 42 && px <= 110) { chosen = st; break; }
      }
      const barW = Math.round(clamp(chosen / miPerPx, 36, 112));
      scaleBar.style.width = `${barW}px`;
      scaleLbl.textContent = `${fmtInt(chosen)} mi`;
    }

    function drawMercatorMap(ctx, T) {
      const sw = mercScaleW();
      const ox = W * 0.5 - camMx * sw;
      const oy = H * 0.5 - camMy * sw;
      const vMx0 = (0 - ox) / sw, vMx1 = (W - ox) / sw;
      const vMy0 = (0 - oy) / sw, vMy1 = (H - oy) / sw;

      // 1. Subtle bathymetric graticule
      const latStep = zoom >= 8 ? 5 : (zoom >= 3.5 ? 10 : 30);
      const lonStep = zoom >= 8 ? 5 : (zoom >= 3.5 ? 10 : 30);
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = 'rgba(142, 178, 228, 0.065)';
      ctx.beginPath();
      for (let la = -60; la <= 75; la += latStep) {
        if (la === 0) continue;
        const y = oy + mercY(la) * sw;
        if (y >= 0 && y <= H) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      }
      for (let lo = -180; lo <= 180; lo += lonStep) {
        const x = ox + mercX(lo) * sw;
        if (x >= 0 && x <= W) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      }
      ctx.stroke();

      // Delicate Equator line
      const yEq = oy + mercY(0) * sw;
      if (yEq >= 0 && yEq <= H) {
        ctx.save();
        ctx.beginPath(); ctx.setLineDash([4, 4]); ctx.moveTo(0, yEq); ctx.lineTo(W, yEq);
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.28)'; ctx.lineWidth = 0.95; ctx.stroke();
        ctx.restore();
      }

      // 2. Real Natural Earth 1:50m Landmasses + Highlighted Visited Countries & 42 US States!
      if (WORLD) {
        const traceRings = (list, close) => {
          ctx.beginPath();
          for (let i = 0; i < list.length; i++) {
            const p = list[i], bb = p.bbox;
            if (bb[2] < vMx0 || bb[0] > vMx1 || bb[3] < vMy0 || bb[1] > vMy1) continue;
            const m = p.merc, n = p.n;
            ctx.moveTo(ox + m[0] * sw, oy + m[1] * sw);
            for (let k = 1; k < n; k++) ctx.lineTo(ox + m[k * 2] * sw, oy + m[k * 2 + 1] * sw);
            if (close) ctx.closePath();
          }
        };

        // Unvisited landmasses
        traceRings(WORLD.land, true);
        ctx.fillStyle = '#131d2f';
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 166, 218, 0.22)';
        ctx.lineWidth = zoom >= 4 ? 0.9 : 0.7;
        ctx.stroke();

        // Visited countries subtly elevated
        traceRings(WORLD.visited, true);
        ctx.fillStyle = '#1b2942';
        ctx.fill();
        ctx.strokeStyle = 'rgba(162, 202, 255, 0.36)';
        ctx.lineWidth = zoom >= 4 ? 1.05 : 0.8;
        ctx.stroke();

        // Subtle visited US state highlight (42 states + DC)
        const usVisAlpha = clamp(0.065 + (zoom - 1) * 0.025, 0.065, 0.16);
        ctx.beginPath();
        for (const [st, rings] of Object.entries(WORLD.usStates)) {
          if (!visitedUS.has(st)) continue;
          for (let i = 0; i < rings.length; i++) {
            const p = rings[i], bb = p.bbox;
            if (bb[2] < vMx0 || bb[0] > vMx1 || bb[3] < vMy0 || bb[1] > vMy1) continue;
            const m = p.merc, n = p.n;
            ctx.moveTo(ox + m[0] * sw, oy + m[1] * sw);
            for (let k = 1; k < n; k++) ctx.lineTo(ox + m[k * 2] * sw, oy + m[k * 2 + 1] * sw);
            ctx.closePath();
          }
        }
        ctx.fillStyle = `rgba(98, 152, 238, ${usVisAlpha.toFixed(3)})`;
        ctx.fill();

        // Country interior borders
        traceRings(WORLD.borders, false);
        ctx.strokeStyle = 'rgba(148, 184, 232, 0.17)';
        ctx.lineWidth = 0.7;
        ctx.stroke();

        // US interior state lines (sharpen cleanly as you zoom in!)
        traceRings(WORLD.usBorders, false);
        ctx.strokeStyle = `rgba(164, 200, 248, ${clamp(0.13 + (zoom - 1) * 0.042, 0.13, 0.30).toFixed(3)})`;
        ctx.lineWidth = zoom >= 3 ? 0.85 : 0.55;
        ctx.stroke();
      }

      // 3. True Geodesic Great-Circle Flight Arcs Colored by Time!
      const cDay = cutoffDay();
      if (showArcs) {
        let leadArc = null;
        for (let ai = 0; ai < arcCurves.length; ai++) {
          const ac = arcCurves[ai];
          if (ac.day > cDay) continue;
          const matchYr = selYear === 0 || ac.yr === selYear;
          const isRecent = playing && ac.day >= cDay - 140;
          if (isRecent) leadArc = ac;
          const alpha = !matchYr ? 0.04 : (isRecent ? 0.86 : (selYear > 0 ? 0.62 : 0.32));
          ctx.beginPath();
          let pen = false;
          for (let k = 0; k < ac.steps; k++) {
            const mx = ac.pts2d[k * 2], my = ac.pts2d[k * 2 + 1];
            const prevMx = k > 0 ? ac.pts2d[(k - 1) * 2] : mx;
            if (my < 0.04 || (k > 0 && Math.abs(mx - prevMx) > 0.45)) { pen = false; continue; }
            const sx = ox + mx * sw, sy = oy + my * sw;
            if (!pen) { ctx.moveTo(sx, sy); pen = true; } else ctx.lineTo(sx, sy);
          }
          ctx.strokeStyle = `rgba(${ac.rgb[0]},${ac.rgb[1]},${ac.rgb[2]},${alpha})`;
          ctx.lineWidth = isRecent ? 2.1 : (selYear > 0 && matchYr ? 1.45 : 1.0);
          ctx.stroke();
        }
        // Luminous comet tip on active replay leg
        if (leadArc) {
          const endMx = leadArc.pts2d[(leadArc.steps - 1) * 2];
          const endMy = leadArc.pts2d[(leadArc.steps - 1) * 2 + 1];
          const lx = ox + endMx * sw, ly = oy + endMy * sw;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(glowSprites[Math.min(15, Math.floor(leadArc.tf * 16))], lx - 16, ly - 16, 32, 32);
          ctx.restore();
          ctx.beginPath(); ctx.arc(lx, ly, 3.4, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff'; ctx.fill();
        }
      }

      // 4. ALL 17,151 INDIVIDUAL GEOTAGGED DATAPOINTS — TIME-COLORED LUMINOUS MULTI-PASS!
      let visCnt = 0;
      if (GEO && GEO.n) {
        const order = GEO.dayOrder;
        const glowR = clamp(5.8 + Math.log2(zoom) * 1.35, 5.8, 12.5);
        const ptSz = clamp(1.95 + Math.log2(zoom) * 0.65, 1.95, 5.4);
        const cellSz = 4;
        const gW = Math.ceil(W / cellSz), gH = Math.ceil(H / cellSz);
        if (cellHits.length < gW * gH) cellHits = new Uint8Array(gW * gH);
        else cellHits.fill(0, 0, gW * gH);

        // Pass A: Dimmed ghost layer for non-selected years (when year filter active)
        if (selYear > 0) {
          ctx.fillStyle = 'rgba(155, 182, 224, 0.11)';
          for (let k = 0; k < GEO.n; k++) {
            const i = order[k];
            if (GEO.day[i] > cDay || GEO.year[i] === selYear) continue;
            const sx = ox + GEO.mx[i] * sw, sy = oy + GEO.my[i] * sw;
            if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
            ctx.fillRect(sx - 0.8, sy - 0.8, 1.6, 1.6);
          }
        }

        // Pass B: Luminous Gaussian additive glow halos (screen-bucketed so highways shine without washing out cities!)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = selYear > 0 ? 0.85 : 0.62;
        for (let k = 0; k < GEO.n; k++) {
          const i = order[k];
          if (GEO.day[i] > cDay) break;
          if (selYear > 0 && GEO.year[i] !== selYear) continue;
          const sx = ox + GEO.mx[i] * sw, sy = oy + GEO.my[i] * sw;
          if (sx < -glowR || sx > W + glowR || sy < -glowR || sy > H + glowR) continue;
          const cx = clamp((sx / cellSz) | 0, 0, gW - 1);
          const cy = clamp((sy / cellSz) | 0, 0, gH - 1);
          const ci = cy * gW + cx;
          if (cellHits[ci] < 3) {
            cellHits[ci]++;
            ctx.drawImage(glowSprites[GEO.tBucket[i]], sx - glowR, sy - glowR, glowR * 2, glowR * 2);
          }
        }
        ctx.restore();

        // Pass C: Crisp individual cores for ALL matching GPS datapoints (oldest -> newest)
        const drawCircles = ptSz >= 3.2;
        const rad = ptSz * 0.54;
        for (let k = 0; k < GEO.n; k++) {
          const i = order[k];
          if (GEO.day[i] > cDay) break;
          if (selYear > 0 && GEO.year[i] !== selYear) continue;
          const sx = ox + GEO.mx[i] * sw, sy = oy + GEO.my[i] * sw;
          if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
          visCnt++;
          ctx.fillStyle = `rgba(${GEO.tR[i]},${GEO.tG[i]},${GEO.tB[i]},0.92)`;
          if (drawCircles) {
            ctx.beginPath();
            ctx.arc(sx, sy, rad, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(sx - ptSz * 0.5, sy - ptSz * 0.5, ptSz, ptSz);
          }
        }
      }

      // 5. Left-margin latitude ticks (visually framing the 114.75° span!)
      ctx.font = `500 10px ${T.mono}`;
      ctx.textAlign = 'left';
      for (const la of [60, 30, 0, -30, -50]) {
        const y = oy + mercY(la) * sw;
        if (y < 42 || y > H - 14) continue;
        ctx.fillStyle = la === 0 ? 'rgba(45, 212, 191, 0.72)' : 'rgba(176, 198, 232, 0.42)';
        ctx.fillText(la === 0 ? '0° EQ' : `${Math.abs(la)}°${la > 0 ? 'N' : 'S'}`, 8, y - 3);
      }

      // 6. Collision-avoided cartographic landmark labels
      const drawnBoxes = [];
      for (let li = 0; li < WORLD_LANDMARKS.length; li++) {
        const lm = WORLD_LANDMARKS[li];
        if (zoom < lm.minZ || zoom > lm.maxZ) continue;
        const sx = ox + mercX(lm.lon) * sw, sy = oy + mercY(lm.lat) * sw;
        if (sx < 26 || sx > W - 56 || sy < 36 || sy > H - 14) continue;
        const txt = lm.sub ? `${lm.name} ${lm.sub}` : lm.name;
        ctx.font = `500 ${zoom >= 3.5 ? 10.5 : 9.8}px ${T.sans}`;
        const tw = ctx.measureText(txt).width;
        const isR = lm.align === 'right';
        const tx = isR ? sx - 6 : sx + 6, ty = sy + 3;
        const bx0 = isR ? tx - tw - 3 : tx - 2, bx1 = isR ? tx + 2 : tx + tw + 3;
        const by0 = ty - 10, by1 = ty + 4;
        if (bx0 < 4 || bx1 > W - 4) continue;
        if (drawnBoxes.some(b => bx0 < b[2] && bx1 > b[0] && by0 < b[3] && by1 > b[1])) continue;
        drawnBoxes.push([bx0, by0, bx1, by1]);
        ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.78)'; ctx.fill();
        ctx.textAlign = isR ? 'right' : 'left';
        ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(7, 11, 20, 0.92)';
        ctx.strokeText(txt, tx, ty);
        ctx.fillStyle = 'rgba(232, 240, 252, 0.88)';
        ctx.fillText(txt, tx, ty);
      }

      // 7. Hover / Pinned reticle ring
      const activePt = hoverIdx >= 0 ? hoverIdx : pinnedIdx;
      if (activePt >= 0 && GEO) {
        const hx = ox + GEO.mx[activePt] * sw, hy = oy + GEO.my[activePt] * sw;
        ctx.beginPath(); ctx.arc(hx, hy, 8, 0, Math.PI * 2);
        ctx.strokeStyle = `rgb(${GEO.tR[activePt]},${GEO.tG[activePt]},${GEO.tB[activePt]})`;
        ctx.lineWidth = 2.6; ctx.stroke();
        ctx.beginPath(); ctx.arc(hx, hy, 5.2, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
      }

      const yrTxt = selYear > 0 ? `Year ${selYear}` : (replayFrac < 0.999 ? `≤ ${fmtMonth2018(cDay)}` : '2019–2026');
      hint.textContent = TOUCH ? MAP_GESTURE : `${fmtInt(visCnt)} GPS pts in view · ${yrTxt} · ${zoom.toFixed(1)}× · ${MAP_GESTURE}`;
    }

    function drawDarkGlobe(ctx, T) {
      const ctr = globeProj(0, 0, 0);
      const R = ctr.R;

      // Soft outer atmospheric halo
      const atm = ctx.createRadialGradient(ctr.sx, ctr.sy, R * 0.92, ctr.sx, ctr.sy, R * 1.15);
      atm.addColorStop(0, 'rgba(62, 132, 246, 0.24)');
      atm.addColorStop(0.55, 'rgba(42, 102, 214, 0.08)');
      atm.addColorStop(1, 'rgba(7, 12, 22, 0)');
      ctx.beginPath(); ctx.arc(ctr.sx, ctr.sy, R * 1.15, 0, Math.PI * 2);
      ctx.fillStyle = atm; ctx.fill();

      // Deep bathymetric ocean sphere
      const sph = ctx.createRadialGradient(ctr.sx - R * 0.34, ctr.sy - R * 0.34, R * 0.08, ctr.sx, ctr.sy, R * 1.05);
      sph.addColorStop(0, '#132442');
      sph.addColorStop(0.68, '#0b1528');
      sph.addColorStop(1, '#060c18');
      ctx.beginPath(); ctx.arc(ctr.sx, ctr.sy, R, 0, Math.PI * 2);
      ctx.fillStyle = sph; ctx.fill();

      // Clip interior globe surface layers cleanly to the sphere limb
      ctx.save();
      ctx.beginPath(); ctx.arc(ctr.sx, ctr.sy, R, 0, Math.PI * 2); ctx.clip();

      // Spherical graticule
      ctx.strokeStyle = 'rgba(148, 184, 236, 0.08)'; ctx.lineWidth = 0.7;
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath(); let pen = false;
        for (let lon = -180; lon <= 180; lon += 6) {
          const p = globeProj(...ll2xyz(lat, lon, 1));
          if (p.z > -0.02) { if (!pen) { ctx.moveTo(p.sx, p.sy); pen = true; } else ctx.lineTo(p.sx, p.sy); } else pen = false;
        }
        ctx.stroke();
      }
      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath(); let pen = false;
        for (let lat = -78; lat <= 78; lat += 6) {
          const p = globeProj(...ll2xyz(lat, lon, 1));
          if (p.z > -0.02) { if (!pen) { ctx.moveTo(p.sx, p.sy); pen = true; } else ctx.lineTo(p.sx, p.sy); } else pen = false;
        }
        ctx.stroke();
      }
      // Equator
      ctx.beginPath(); let eqP = false;
      for (let lon = -180; lon <= 180; lon += 5) {
        const p = globeProj(...ll2xyz(0, lon, 1));
        if (p.z > -0.02) { if (!eqP) { ctx.moveTo(p.sx, p.sy); eqP = true; } else ctx.lineTo(p.sx, p.sy); } else eqP = false;
      }
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.30)'; ctx.setLineDash([4, 3]); ctx.stroke(); ctx.setLineDash([]);

      // Real Natural Earth 1:50m continents & country borders projected onto 3D sphere
      if (WORLD) {
        const fillGlobePolys = (list, fillCol, strokeCol) => {
          ctx.beginPath();
          for (let i = 0; i < list.length; i++) {
            const poly = list[i], arr = poly.xyz, n = poly.n;
            let anyFront = false;
            for (let k = 0; k < n; k++) {
              const p = globeProj(arr[k * 3], arr[k * 3 + 1], arr[k * 3 + 2]);
              if (p.z > 0.01) { anyFront = true; break; }
            }
            if (!anyFront) continue;
            for (let k = 0; k < n; k++) {
              const p = globeProj(arr[k * 3], arr[k * 3 + 1], arr[k * 3 + 2]);
              let sx = p.sx, sy = p.sy;
              if (p.z < 0) {
                // Clamp back-hemisphere vertices cleanly onto silhouette limb
                const len = Math.hypot(p.rx, p.ry) || 1;
                sx = ctr.sx + (p.rx / len) * R * 1.002;
                sy = ctr.sy - (p.ry / len) * R * 1.002;
              }
              if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
            }
            ctx.closePath();
          }
          ctx.fillStyle = fillCol; ctx.fill();
          ctx.strokeStyle = strokeCol; ctx.lineWidth = 0.75; ctx.stroke();
        };

        fillGlobePolys(WORLD.land, '#142035', 'rgba(130, 166, 218, 0.22)');
        fillGlobePolys(WORLD.visited, '#1d2d4a', 'rgba(164, 204, 255, 0.38)');

        const strokeGlobeLines = (list, col, lw) => {
          ctx.beginPath();
          for (let i = 0; i < list.length; i++) {
            const arr = list[i].xyz, n = list[i].n;
            let pen = false;
            for (let k = 0; k < n; k++) {
              const p = globeProj(arr[k * 3], arr[k * 3 + 1], arr[k * 3 + 2]);
              if (p.z > 0.0) {
                if (!pen) { ctx.moveTo(p.sx, p.sy); pen = true; } else ctx.lineTo(p.sx, p.sy);
              } else pen = false;
            }
          }
          ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
        };
        strokeGlobeLines(WORLD.borders, 'rgba(148, 184, 232, 0.18)', 0.65);
        strokeGlobeLines(WORLD.usBorders, 'rgba(164, 200, 248, 0.16)', 0.55);
      }

      // ALL 17,151 TIME-COLORED GPS POINTS ON THE 3D GLOBE!
      const cDay = cutoffDay();
      let visCnt = 0;
      if (GEO && GEO.n) {
        const order = GEO.dayOrder;
        const glowR = clamp(5.2 * Math.sqrt(gZoom), 5.0, 9.5);
        const ptSz = clamp(1.85 * Math.sqrt(gZoom), 1.75, 3.6);
        const cellSz = 4;
        const gW = Math.ceil(W / cellSz), gH = Math.ceil(H / cellSz);
        if (cellHits.length < gW * gH) cellHits = new Uint8Array(gW * gH);
        else cellHits.fill(0, 0, gW * gH);

        if (selYear > 0) {
          ctx.fillStyle = 'rgba(155, 182, 224, 0.10)';
          for (let k = 0; k < GEO.n; k++) {
            const i = order[k];
            if (GEO.day[i] > cDay || GEO.year[i] === selYear) continue;
            const p = globeProj(GEO.ux[i], GEO.uy[i], GEO.uz[i]);
            if (p.z <= 0.01) continue;
            ctx.fillRect(p.sx - 0.75, p.sy - 0.75, 1.5, 1.5);
          }
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = selYear > 0 ? 0.85 : 0.60;
        for (let k = 0; k < GEO.n; k++) {
          const i = order[k];
          if (GEO.day[i] > cDay) break;
          if (selYear > 0 && GEO.year[i] !== selYear) continue;
          const p = globeProj(GEO.ux[i], GEO.uy[i], GEO.uz[i]);
          if (p.z <= 0.01) continue;
          const cx = clamp((p.sx / cellSz) | 0, 0, gW - 1);
          const cy = clamp((p.sy / cellSz) | 0, 0, gH - 1);
          const ci = cy * gW + cx;
          if (cellHits[ci] < 3) {
            cellHits[ci]++;
            ctx.drawImage(glowSprites[GEO.tBucket[i]], p.sx - glowR, p.sy - glowR, glowR * 2, glowR * 2);
          }
        }
        ctx.restore();

        for (let k = 0; k < GEO.n; k++) {
          const i = order[k];
          if (GEO.day[i] > cDay) break;
          if (selYear > 0 && GEO.year[i] !== selYear) continue;
          const p = globeProj(GEO.ux[i], GEO.uy[i], GEO.uz[i]);
          if (p.z <= 0.01) continue;
          visCnt++;
          ctx.fillStyle = `rgba(${GEO.tR[i]},${GEO.tG[i]},${GEO.tB[i]},0.92)`;
          ctx.fillRect(p.sx - ptSz * 0.5, p.sy - ptSz * 0.5, ptSz, ptSz);
        }
      }
      ctx.restore(); // end sphere clip so elevated 3D arcs can lift cleanly above horizon!

      // Crisp luminous limb ring
      ctx.beginPath(); ctx.arc(ctr.sx, ctr.sy, R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(130, 178, 245, 0.34)'; ctx.lineWidth = 1.2; ctx.stroke();

      // 3D Time-Colored Great-Circle Flight Arcs
      if (showArcs) {
        let leadPt = null, leadTf = 1;
        for (let ai = 0; ai < arcCurves.length; ai++) {
          const ac = arcCurves[ai];
          if (ac.day > cDay) continue;
          const matchYr = selYear === 0 || ac.yr === selYear;
          const isRecent = playing && ac.day >= cDay - 140;
          const alpha = !matchYr ? 0.04 : (isRecent ? 0.88 : (selYear > 0 ? 0.65 : 0.34));
          ctx.beginPath(); let pen = false;
          for (let k = 0; k < ac.steps; k++) {
            const p = globeProj(ac.pts3d[k * 3], ac.pts3d[k * 3 + 1], ac.pts3d[k * 3 + 2]);
            if (p.z > -0.05) {
              if (!pen) { ctx.moveTo(p.sx, p.sy); pen = true; } else ctx.lineTo(p.sx, p.sy);
              if (isRecent && k === ac.steps - 1) { leadPt = p; leadTf = ac.tf; }
            } else pen = false;
          }
          ctx.strokeStyle = `rgba(${ac.rgb[0]},${ac.rgb[1]},${ac.rgb[2]},${alpha})`;
          ctx.lineWidth = isRecent ? 2.2 : (selYear > 0 && matchYr ? 1.5 : 1.0);
          ctx.stroke();
        }
        if (leadPt) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(glowSprites[Math.min(15, Math.floor(leadTf * 16))], leadPt.sx - 15, leadPt.sy - 15, 30, 30);
          ctx.restore();
          ctx.beginPath(); ctx.arc(leadPt.sx, leadPt.sy, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff'; ctx.fill();
        }
      }

      // Key globe labels (front hemisphere, collision-checked)
      const drawn = [];
      ctx.font = `500 10px ${T.sans}`;
      for (const lm of WORLD_LANDMARKS) {
        if (lm.minZ > 2.5) continue;
        const p = globeProj(...ll2xyz(lm.lat, lm.lon, 1.01));
        if (p.z < 0.20) continue;
        const txt = lm.sub ? `${lm.name} ${lm.sub}` : lm.name;
        const tw = ctx.measureText(txt).width;
        // Labels point away from the middle, unless that runs off a narrow frame.
        const rightSide = p.sx >= ctr.sx ? p.sx + tw + 9 <= W || p.sx - tw - 9 < 0 : p.sx - tw - 9 < 0;
        const tx = p.sx + (rightSide ? 7 : -7), ty = p.sy + 3;
        const bx0 = rightSide ? tx - 2 : tx - tw - 2, bx1 = rightSide ? tx + tw + 2 : tx + 2;
        const by0 = ty - 10, by1 = ty + 4;
        if (drawn.some(b => bx0 < b[2] && bx1 > b[0] && by0 < b[3] && by1 > b[1])) continue;
        drawn.push([bx0, by0, bx1, by1]);
        ctx.beginPath(); ctx.arc(p.sx, p.sy, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
        ctx.textAlign = rightSide ? 'left' : 'right';
        ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(7, 11, 20, 0.92)'; ctx.strokeText(txt, tx, ty);
        ctx.fillStyle = 'rgba(235, 242, 255, 0.92)'; ctx.fillText(txt, tx, ty);
      }

      const yrTxt = selYear > 0 ? `Year ${selYear}` : (replayFrac < 0.999 ? `≤ ${fmtMonth2018(cDay)}` : '2019–2026');
      hint.textContent = TOUCH ? 'drag to turn · pinch to zoom · tap a dot' : `${fmtInt(visCnt)} GPS pts on front hemisphere · ${yrTxt} · drag to orbit · scroll to zoom`;
    }

    function drawBlindOverlay(ctx, T) {
      if (!showBlind) return;
      const bw = Math.min(280, W - 20), bh = 60, bx = 10, by = Math.max(40, hint.offsetTop + hint.offsetHeight + 8); // clear of the status box, which wraps on a phone
      ctx.fillStyle = 'rgba(10, 14, 24, 0.94)'; ctx.strokeStyle = '#e05263'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 7); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'left';
      ctx.font = `600 10px ${T.mono}`; ctx.fillStyle = '#f87171';
      ctx.fillText(fitText(ctx, bw - 20, `GPS BLIND SPOT · ${fmtInt(A.stats.no_gps_count)} ASSETS (38.1%)`, `GPS BLIND SPOT · ${fmtInt(A.stats.no_gps_count)}`), bx + 10, by + 18);
      ctx.font = `400 10.5px ${T.sans}`; ctx.fillStyle = 'rgba(235, 241, 252, 0.88)';
      ctx.fillText('98.4% of dedicated-camera frames (7,404)', bx + 10, by + 36);
      ctx.fillText('carry no GPS and never appear on this map.', bx + 10, by + 50);
    }

    function render() {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const T = readTheme(fig);
      const dpr = canvas.width / Math.max(1, W);
      ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H);
      if (mapMode === 'map') drawMercatorMap(ctx, T);
      else drawDarkGlobe(ctx, T);
      drawBlindOverlay(ctx, T);
      ctx.restore();
      updateScaleBar();
    }

    function kick() {
      if (raf) return;
      lastT = performance.now();
      const step = now => {
        const dt = clamp((now - lastT) / 1000, 0, 0.05);
        lastT = now;
        let act = false;
        const k = Math.min(1, dt * 8.5);
        if (Math.abs(tCamMx - camMx) > 0.0002 || Math.abs(tCamMy - camMy) > 0.0002 || Math.abs(tZoom - zoom) > 0.005) {
          camMx += (tCamMx - camMx) * k;
          camMy += (tCamMy - camMy) * k;
          zoom += (tZoom - zoom) * k;
          act = true;
        }
        if (Math.abs(tgYaw - gYaw) > 0.001 || Math.abs(tgPitch - gPitch) > 0.001 || Math.abs(tgZoom - gZoom) > 0.004) {
          gYaw += (tgYaw - gYaw) * k;
          gPitch += (tgPitch - gPitch) * k;
          gZoom += (tgZoom - gZoom) * k;
          act = true;
        }
        if (playing) {
          replayFrac = Math.min(1, replayFrac + dt * 0.13);
          scrub.value = String(Math.round(replayFrac * 100));
          updateReadout();
          act = true;
          if (replayFrac >= 1) {
            playing = false;
            ui.btns.play.setAttribute('aria-pressed', 'false');
            ui.btns.play.textContent = '▶ Replay 2019–26';
          }
        }
        render();
        if (act) raf = requestAnimationFrame(step);
        else raf = 0;
      };
      raf = requestAnimationFrame(step);
    }

    function showPointCard(idx, isPinned) {
      const pIdx = GEO.photoIdx[idx];
      const isVid = GEO.kind[idx] === 1;
      const tCol = `rgb(${GEO.tR[idx]},${GEO.tG[idx]},${GEO.tB[idx]})`;
      const latS = `${Math.abs(GEO.lat[idx]).toFixed(1)}°${GEO.lat[idx] >= 0 ? 'N' : 'S'}`;
      const lonS = `${Math.abs(GEO.lon[idx]).toFixed(1)}°${GEO.lon[idx] >= 0 ? 'E' : 'W'}`;
      const dateStr = fmtMonth2018(GEO.day[idx]);
      const hId = GEO.hubId[idx];
      const placeStr = (hId < hubs.length) ? hubs[hId].name : 'En route';
      const tCtx = cardThumb.getContext('2d');
      if (pIdx < 65535 && window.__phThumb) {
        window.__phThumb.draw(tCtx, pIdx, 136);
        cardThumb.hidden = false;
      } else {
        cardThumb.hidden = true;
      }
      const lensStr = (pIdx < 65535 && D.embedding.lens_lut)
        ? (D.embedding.lens_lut[BIN.lensId[pIdx]] || GEAR_NAMES[GEO.gear[idx]])
        : GEAR_NAMES[GEO.gear[idx]];
      const exifStr = pIdx < 65535 ? fmtExifExposure(BIN, pIdx) : 'Geotagged video clip';
      cardInfo.innerHTML =
        `<div class="oc-top"><span class="oc-dot" style="background:${tCol}"></span><span>${esc(dateStr)} · ${esc(placeStr.split(/,| \(/)[0])}</span></div>` +
        `<div class="oc-meta">${esc(lensStr)} · about ${latS}, ${lonS}</div>` +
        `<div class="oc-sub">${esc(exifStr || (isVid ? 'Video' : 'Photo'))} · Aes ${(GEO.aes[idx] / 255).toFixed(2)}</div>`;
      card.classList.toggle('pinned', !!isPinned);
      cardClose.hidden = !isPinned;
      card.hidden = false;
    }

    function findNearestGeo(mxS, myS) {
      if (!GEO) return -1;
      const cDay = cutoffDay();
      if (mapMode === 'map') {
        const [wMx, wMy] = screenToMerc(mxS, myS);
        const gx = clamp(Math.floor(wMx * G_COLS), 0, G_COLS - 1);
        const gy = clamp(Math.floor(wMy * G_ROWS), 0, G_ROWS - 1);
        let best = -1, bd = 13;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const cx = gx + dx, cy = gy + dy;
            if (cx < 0 || cx >= G_COLS || cy < 0 || cy >= G_ROWS) continue;
            const bkt = geoBuckets[cy * G_COLS + cx];
            for (let k = bkt.length - 1; k >= 0; k--) {
              const i = bkt[k];
              if (GEO.day[i] > cDay) continue;
              if (selYear > 0 && GEO.year[i] !== selYear) continue;
              const [sx, sy] = mercToScreen(GEO.mx[i], GEO.my[i]);
              const d = Math.hypot(mxS - sx, myS - sy);
              if (d < bd) { bd = d; best = i; }
            }
          }
        }
        return best;
      }
      // Globe nearest front point
      let best = -1, bd = 12;
      for (let i = GEO.n - 1; i >= 0; i--) {
        if (GEO.day[i] > cDay) continue;
        if (selYear > 0 && GEO.year[i] !== selYear) continue;
        const p = globeProj(GEO.ux[i], GEO.uy[i], GEO.uz[i]);
        if (p.z <= 0.05) continue;
        const d = Math.hypot(mxS - p.sx, myS - p.sy);
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    }

    function setMapMode(m) {
      mapMode = m;
      mapSeg.set(m);
      hoverIdx = -1;
      if (pinnedIdx < 0) card.hidden = true;
      render();
      updateReadout();
    }

    function flyRegion(id) {
      const rg = REGIONS.find(x => x.id === id) || REGIONS[0];
      selRegion = rg.id;
      selHub = -1;
      syncRegionBtns();
      tCamMx = mercX(rg.lon); tCamMy = mercY(rg.lat); tZoom = rg.zoom;
      tgYaw = rg.yaw; tgPitch = rg.pitch; tgZoom = rg.gZoom;
      if (reducedMotion) { camMx = tCamMx; camMy = tCamMy; zoom = tZoom; gYaw = tgYaw; gPitch = tgPitch; gZoom = tgZoom; render(); }
      else kick();
      updateReadout();
    }

    function focusHub(substr, yw, pt, z2d = 8.5) {
      const idx = hubs.findIndex(x => x.name.toLowerCase().includes(substr.toLowerCase()));
      if (idx >= 0) selHub = idx;
      selRegion = '';
      syncRegionBtns();
      const hb = hubs[selHub >= 0 ? selHub : 0];
      tCamMx = mercX(hb.lon); tCamMy = mercY(hb.lat); tZoom = z2d;
      tgYaw = yw !== undefined ? yw : -(hb.lon * Math.PI / 180);
      tgPitch = pt !== undefined ? pt : clamp(hb.lat * Math.PI / 180 * 0.9, -1.05, 1.05);
      tgZoom = 1.95;
      if (reducedMotion) { camMx = tCamMx; camMy = tCamMy; zoom = tZoom; gYaw = tgYaw; gPitch = tgPitch; gZoom = tgZoom; render(); }
      else kick();
      updateReadout();
    }

    function resetAll() {
      playing = false; replayFrac = 1.0; selYear = 0; selHub = -1; pinnedIdx = -1; hoverIdx = -1;
      card.hidden = true; card.classList.remove('pinned'); cardClose.hidden = true;
      showBlind = false; ui.btns.blind.setAttribute('aria-pressed', 'false');
      scrub.value = '100';
      ui.btns.play.setAttribute('aria-pressed', 'false'); ui.btns.play.textContent = '▶ Replay 2019–26';
      syncYearBtns();
      flyRegion('world');
    }

    function togglePlay() {
      if (reducedMotion) { replayFrac = 1; scrub.value = '100'; render(); updateReadout(); return; }
      if (playing) {
        playing = false; ui.btns.play.setAttribute('aria-pressed', 'false'); ui.btns.play.textContent = '▶ Replay 2019–26';
      } else {
        if (selYear > 0) { selYear = 0; syncYearBtns(); }
        if (replayFrac >= 0.99) replayFrac = 0.01;
        playing = true; ui.btns.play.setAttribute('aria-pressed', 'true'); ui.btns.play.textContent = '❚❚ Pause';
        kick();
      }
    }

    bPlus.addEventListener('click', () => {
      if (mapMode === 'map') tZoom = clamp(tZoom * 1.75, 1.0, 16.0);
      else tgZoom = clamp(tgZoom * 1.35, 0.85, 3.6);
      kick();
    });
    bMinus.addEventListener('click', () => {
      if (mapMode === 'map') {
        tZoom = clamp(tZoom / 1.75, 1.0, 16.0);
        if (tZoom <= 1.05) { tCamMx = mercX(-8); tCamMy = mercY(18); selRegion = 'world'; syncRegionBtns(); }
      } else {
        tgZoom = clamp(tgZoom / 1.35, 0.85, 3.6);
      }
      kick();
    });
    bRst.addEventListener('click', resetAll);

    function panMap(dx, dy) {
      const sw = mercScaleW();
      camMx = clamp(camMx - dx / sw, 0.04, 0.96);
      camMy = clamp(camMy - dy / sw, 0.16, 0.78);
      tCamMx = camMx; tCamMy = camMy;
    }

    let dragging = false, moved = false, lx = 0, ly = 0;
    const pinched = addPinch(mapWrap, (scale, dx, dy, x, y) => {
      if (mapMode === 'map') {
        const rect = canvas.getBoundingClientRect();
        const [wx, wy] = screenToMerc(x - rect.left, y - rect.top);
        zoom = tZoom = clamp(zoom * scale, 1.0, 16.0);
        const [sx, sy] = mercToScreen(wx, wy);
        panMap(dx + (x - rect.left) - sx, dy + (y - rect.top) - sy);
      } else {
        gZoom = tgZoom = clamp(gZoom * scale, 0.85, 3.6);
      }
      render();
    });
    mapWrap.addEventListener('pointerdown', e => {
      if (pinched() || e.target.tagName === 'BUTTON') return;
      dragging = true; moved = false; lx = e.clientX; ly = e.clientY;
      mapWrap.setPointerCapture(e.pointerId);
    });
    mapWrap.addEventListener('pointermove', e => {
      if (pinched()) return;
      const rect = canvas.getBoundingClientRect();
      const mxS = e.clientX - rect.left, myS = e.clientY - rect.top;
      if (dragging) {
        const dx = e.clientX - lx, dy = e.clientY - ly;
        if (Math.hypot(dx, dy) > 2) moved = true;
        lx = e.clientX; ly = e.clientY;
        if (mapMode === 'map') {
          panMap(dx, dy);
        } else {
          gYaw += dx * 0.008 / Math.sqrt(gZoom);
          gPitch = clamp(gPitch + dy * 0.008 / Math.sqrt(gZoom), -1.35, 1.35);
          tgYaw = gYaw; tgPitch = gPitch;
        }
        render();
        return;
      }
      const best = findNearestGeo(mxS, myS);
      if (best !== hoverIdx) {
        hoverIdx = best;
        if (best >= 0) showPointCard(best, pinnedIdx === best);
        else if (pinnedIdx >= 0) showPointCard(pinnedIdx, true);
        else card.hidden = true;
        render();
      }
    });
    mapWrap.addEventListener('pointerup', e => {
      if (!dragging) return;
      dragging = false;
      if (!moved && !pinched()) {
        const rect = canvas.getBoundingClientRect();
        const best = findNearestGeo(e.clientX - rect.left, e.clientY - rect.top);
        if (best >= 0) {
          pinnedIdx = best;
          showPointCard(best, true);
          render();
        }
      }
    });
    mapWrap.addEventListener('pointercancel', () => { dragging = false; });
    mapWrap.addEventListener('pointerleave', () => {
      if (!dragging && hoverIdx >= 0) {
        hoverIdx = -1;
        if (pinnedIdx >= 0) showPointCard(pinnedIdx, true);
        else card.hidden = true;
        render();
      }
    });
    mapWrap.addEventListener('wheel', e => {
      if (Math.abs(e.deltaY) < 2) return;
      e.preventDefault();
      if (mapMode === 'map') {
        const rect = canvas.getBoundingClientRect();
        const mxS = e.clientX - rect.left, myS = e.clientY - rect.top;
        const [wMx, wMy] = screenToMerc(mxS, myS);
        const factor = e.deltaY > 0 ? 0.78 : 1.30;
        const nextZ = clamp(tZoom * factor, 1.0, 16.0);
        if (nextZ > tZoom) {
          tCamMx = clamp(lerp(tCamMx, wMx, 0.30), 0.04, 0.96);
          tCamMy = clamp(lerp(tCamMy, wMy, 0.30), 0.16, 0.78);
        }
        tZoom = nextZ;
        if (tZoom <= 1.04) { tCamMx = mercX(-8); tCamMy = mercY(18); selRegion = 'world'; syncRegionBtns(); }
      } else {
        tgZoom = clamp(tgZoom * (e.deltaY > 0 ? 0.86 : 1.16), 0.85, 3.6);
      }
      kick();
    }, { passive: false });

    function resize() {
      W = stageW(mapWrap);
      H = W < 520 ? Math.round(clamp(W * 0.72, 240, 320)) : Math.round(clamp(W * 0.49, 326, 424));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      render();
    }

    function updateReadout() {
      const cDay = cutoffDay();
      if (playing || replayFrac < 0.999) {
        let cumMi = 0;
        for (let i = 0; i < legs.length; i++) {
          const ld = legs[i].day !== undefined ? legs[i].day : 0;
          if (ld <= cDay) cumMi = legs[i].cum_mi;
        }
        scrubLbl.textContent = `${fmtMonth2018(Math.min(cDay, TIME_DAY_MAX))} · ${fmtInt(cumMi)} mi (${(cumMi / 238855 * 100).toFixed(1)}% to Moon)`;
      } else {
        scrubLbl.textContent = `2019–2026 · ${fmtInt(A.stats.total_miles)} mi (98.1% to Moon)`;
      }
      if (selYear > 0) {
        const ym = yearsMeta.find(x => x.year === selYear);
        const places = ym && ym.places.length ? ym.places.join(' · ') : 'Global travel';
        ui.readout.innerHTML = `<span><strong style="color:${yearColorHex(selYear)}">${selYear}</strong> · <strong>${fmtInt(ym ? ym.count : 0)} GPS points</strong> · ${fmtInt(ym ? ym.miles : 0)} mi · ${esc(places)}</span><span>${TAP} ${selYear} again or All to restore 2019–2026</span>`;
      } else if (selHub >= 0 && hubs[selHub]) {
        const hb = hubs[selHub];
        const span = hb.first_ym === hb.last_ym ? fmtYM(hb.first_ym) : `${fmtYM(hb.first_ym)}–${fmtYM(hb.last_ym)}`;
        ui.readout.innerHTML = `<span><strong>${esc(hb.name)}</strong> · ${fmtInt(hb.count)} GPS assets (${span}) · avg aesthetic ${hb.avg_aes.toFixed(2)}</span><span>All <strong>${GEO ? fmtInt(GEO.n) : '17,151'} GPS points</strong> · ${A.stats.countries_count} countries + Hong Kong · ${A.stats.us_states_count} US states</span>`;
      } else {
        ui.readout.innerHTML = `<span><strong>${fmtInt(A.stats.total_miles)} miles</strong> across <strong>${A.stats.countries_count} countries</strong> (plus Hong Kong), <strong>${A.stats.us_states_count} US states + D.C.</strong>, and <strong>${A.stats.lat_span.toFixed(2)}°</strong> of latitude</span><span>Color = capture month (2019 indigo → 2026 rose)</span>`;
      }
    }

    observeWidth(mapWrap, resize);
    resize();
    updateReadout();

    return {
      act(cmd) {
        if (cmd === 'play-trip') { replayFrac = 0.01; playing = false; togglePlay(); }
        else if (cmd === 'mode-flat' || cmd === 'mode-map') setMapMode('map');
        else if (cmd === 'mode-globe') setMapMode('globe');
        else if (cmd === 'hub-patagonia') focusHub('Torres del Paine', 1.28, -0.82, 8.2);
        else if (cmd === 'hub-norway') focusHub('Western Fjords', -0.14, 0.96, 10.5);
        else if (cmd === 'hub-tanzania') focusHub('Tanzania', -0.63, -0.05, 9.5);
        else if (cmd === 'hub-tibet') focusHub('Eastern Tibet', -1.72, 0.50, 7.5);
        else if (cmd === 'hub-badlands') focusHub('Badlands', 1.80, 0.72, 8.0);
        else if (cmd.startsWith('fly-hub:')) focusHub(cmd.slice(8));
        else if (cmd.startsWith('region-')) flyRegion(cmd.slice(7));
        else if (cmd.startsWith('year-')) {
          const y = Number(cmd.slice(5));
          selYear = (y >= 2019 && y <= 2026) ? y : 0;
          syncYearBtns(); render(); updateReadout();
        }
        else if (cmd === 'toggle-blindspot') { showBlind = true; ui.btns.blind.setAttribute('aria-pressed', 'true'); render(); updateReadout(); }
      },
      _debugView(opts) {
        if (opts.mode) setMapMode(opts.mode);
        if (opts.region) {
          const rg = REGIONS.find(x => x.id === opts.region) || REGIONS[0];
          selRegion = rg.id; syncRegionBtns();
          camMx = tCamMx = mercX(rg.lon); camMy = tCamMy = mercY(rg.lat); zoom = tZoom = rg.zoom;
          gYaw = tgYaw = rg.yaw; gPitch = tgPitch = rg.pitch; gZoom = tgZoom = rg.gZoom;
        }
        if (opts.year !== undefined) { selYear = opts.year; syncYearBtns(); }
        if (opts.pinIdx !== undefined) { pinnedIdx = opts.pinIdx; hoverIdx = opts.pinIdx; showPointCard(opts.pinIdx, true); }
        else if (opts.clearPin) { pinnedIdx = -1; hoverIdx = -1; card.hidden = true; card.classList.remove('pinned'); cardClose.hidden = true; }
        render(); updateReadout();
      },
    };
  }

  /* =========================================================================
     FIGURE 5: Bartosz-Style Optical Camera Bench + ALL 23,475 Iso-EV Exposures
     ========================================================================= */
  function buildOptics(fig, D, BIN) {
    const O = D.optics;
    let expMode = 'all';
    let selMm = 24;
    let liveAperture = 2.8;
    let liveShutter = 1 / 250;
    let liveIso = 100;
    let hoverPhotoIdx = -1;

    const MODES = [
      ['all', 'All'],
      ['sony', 'Sony'],
      ['canon', 'Canon'],
      ['iphone15', 'iPhone 15'],
      ['drone', 'DJI'],
      ['astro', 'Long ≥1s'],
    ];
    const topGlass = O.top_lenses.find(l => !l.name.startsWith('iPhone'));
    const MODE_FULL = {
      all: 'All Cameras', sony: 'Sony Mirrorless', canon: 'Canon DSLR',
      iphone15: 'iPhone 15 Pro Max', drone: 'DJI Drones', astro: 'Long Exposures ≥1s',
    };

    const ui = makeShell(fig, [], []);
    ui.legend.innerHTML = '';
    const seg = makeSegmented(MODES, 'all', setMode, 'Camera exposure filter');
    ui.legend.appendChild(seg.el);
    ui.actions.innerHTML = '';
    ui.actions.appendChild(makeInlineDots([
      ['blue', 'ISO ≤200'],
      ['amber', '400–1600'],
      ['red', '>1600'],
    ]));

    // Pre-index valid EXIF photo indices once for blazing-fast O(1)-feel hover lookup!
    const validExif = [];
    if (BIN) {
      for (let i = 0; i < BIN.n; i++) {
        if ((BIN.exFlags[i] & 32) && BIN.ap10[i] > 0 && BIN.shU8[i] > 0) validExif.push(i);
      }
    }
    function matchesMode(i) {
      const ef = BIN.exFlags[i];
      if (expMode === 'sony') return !!(ef & 2);
      if (expMode === 'canon') return !!(ef & 4);
      if (expMode === 'iphone15') return !!(ef & 8);
      if (expMode === 'drone') return !!(ef & 16);
      if (expMode === 'astro') return BIN.astro[i] === 1;
      return true;
    }

    const split = h('div', 'ph-split-2');
    const leftWrap = h('div', 'ph-obs-wrap');
    leftWrap.style.cursor = 'pointer';
    const leftCanvas = document.createElement('canvas');
    leftCanvas.setAttribute('role', 'img');
    leftCanvas.setAttribute('aria-label', 'Interactive dark optical chamber with live 35mm FOV ray cone, 9-blade iris diaphragm, and focal-length frequency comb');
    leftWrap.appendChild(leftCanvas);

    const rightWrap = h('div', 'ph-obs-wrap');
    rightWrap.style.cursor = 'crosshair';
    const rightCanvas = document.createElement('canvas');
    rightCanvas.setAttribute('role', 'img');
    rightCanvas.setAttribute('aria-label', 'All 23,475 individual photo exposures plotted over continuous log2 shutter by aperture KDE contours and Iso-EV light diagonals');
    const evMini = createMiniCard('left');
    rightWrap.append(rightCanvas, evMini.el);

    split.append(leftWrap, rightWrap);
    ui.stage.appendChild(split);

    function fmtShut(s) {
      if (s >= 1) return `${s >= 10 ? Math.round(s) : s.toFixed(1)}s`;
      return `1/${Math.max(1, Math.round(1 / s))}s`;
    }

    function setMode(k) {
      expMode = k;
      seg.set(k);
      hoverPhotoIdx = -1;
      evMini.hide();
      if (k === 'iphone15') { liveAperture = 1.78; liveShutter = 1 / 120; liveIso = 80; selMm = 24; }
      else if (k === 'astro') { liveAperture = 1.8; liveShutter = 15; liveIso = 3200; selMm = 14; }
      else if (k === 'sony') { liveAperture = 2.8; liveShutter = 1 / 500; liveIso = 100; selMm = 70; }
      else if (k === 'canon') { liveAperture = 4.0; liveShutter = 1 / 250; liveIso = 100; selMm = 35; }
      else if (k === 'drone') { liveAperture = 2.8; liveShutter = 1 / 500; liveIso = 100; selMm = 24; }
      drawBench(); drawEVPlane(); updateReadout();
    }

    let lW = 360, rW = 380;
    const PANEL_H = 248;

    function drawBench() {
      const w = lW, H = PANEL_H;
      const T = readTheme(fig);
      const dpr = leftCanvas.width / Math.max(1, w);
      const ctx = leftCanvas.getContext('2d');
      if (!ctx) return;
      ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, H);

      // Subtle optical chamber header
      const fovDeg = 2 * Math.atan(18 / Math.max(12, selMm)) * (180 / Math.PI);
      const halfRad = (fovDeg * 0.5) * Math.PI / 180;
      const isPhoneMm = selMm === 24 || selMm === 26;
      const rayCol = isPhoneMm ? '#58a4ff' : '#f5b04f';

      ctx.font = `600 10px ${T.mono}`; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(224, 234, 250, 0.86)';
      ctx.fillText(`OPTICAL BENCH · ${selMm >= 150 ? '136+' : selMm}mm (${Math.round(fovDeg)}° FOV)`, 11, 16);

      // 1. Laser-traced 35mm Optical Ray Cone (top-left)
      const lensX = 64, lensY = 64;
      const irisR = w < 340 ? 28 : 33, irisCX = w - Math.max(irisR + 14, 52), irisCY = 62;
      const coneLen = Math.max(66, irisCX - irisR - lensX - 16);
      const dy = Math.min(38, Math.tan(halfRad) * coneLen * 0.58);

      // Sensor plane
      ctx.fillStyle = '#9aa8c2';
      ctx.beginPath(); ctx.roundRect(18, lensY - 15, 5, 30, 1.5); ctx.fill();
      ctx.font = `500 10px ${T.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(182, 198, 224, 0.65)';
      ctx.fillText('35mm', 20.5, lensY + 26);

      // Sensor-to-lens back rays
      ctx.save();
      ctx.strokeStyle = 'rgba(182, 204, 240, 0.28)'; ctx.setLineDash([2, 2]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(23, lensY - 12); ctx.lineTo(lensX, lensY); ctx.moveTo(23, lensY + 12); ctx.lineTo(lensX, lensY); ctx.stroke();
      ctx.restore();

      // Optical center axis
      ctx.beginPath(); ctx.moveTo(23, lensY); ctx.lineTo(lensX + coneLen, lensY);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 0.8; ctx.stroke();

      // Glowing FOV ray cone
      const coneG = ctx.createLinearGradient(lensX, lensY, lensX + coneLen, lensY);
      coneG.addColorStop(0, rgba(rayCol, 0.34));
      coneG.addColorStop(1, rgba(rayCol, 0.06));
      ctx.beginPath();
      ctx.moveTo(lensX, lensY); ctx.lineTo(lensX + coneLen, lensY - dy); ctx.lineTo(lensX + coneLen, lensY + dy); ctx.closePath();
      ctx.fillStyle = coneG; ctx.fill();
      ctx.strokeStyle = rgba(rayCol, 0.86); ctx.lineWidth = 1.3; ctx.stroke();

      // Shimmering biconvex glass lens element
      ctx.beginPath();
      ctx.moveTo(lensX, lensY - 21);
      ctx.quadraticCurveTo(lensX + 9, lensY, lensX, lensY + 21);
      ctx.quadraticCurveTo(lensX - 9, lensY, lensX, lensY - 21);
      ctx.closePath();
      const lg = ctx.createLinearGradient(lensX - 8, lensY - 20, lensX + 8, lensY + 20);
      lg.addColorStop(0, 'rgba(130, 200, 255, 0.48)');
      lg.addColorStop(1, 'rgba(56, 130, 246, 0.16)');
      ctx.fillStyle = lg; ctx.fill();
      ctx.strokeStyle = '#8cc4ff'; ctx.lineWidth = 1.25; ctx.stroke();

      // 2. Precision 9-Blade Metallic Mechanical Iris Diaphragm (top-right!)
      const openFrac = clamp(1.35 / Math.max(1.35, liveAperture), 0.12, 0.86);
      const holeR = irisR * openFrac * 0.80;
      ctx.beginPath(); ctx.arc(irisCX, irisCY, irisR, 0, Math.PI * 2);
      ctx.fillStyle = '#0d1119'; ctx.fill();
      ctx.strokeStyle = 'rgba(176, 200, 240, 0.36)'; ctx.lineWidth = 1.4; ctx.stroke();

      for (let b = 0; b < 9; b++) {
        const a0 = (b / 9) * Math.PI * 2 + openFrac * 0.42;
        const a1 = ((b + 1.15) / 9) * Math.PI * 2 + openFrac * 0.42;
        const x1 = irisCX + Math.cos(a0) * irisR * 0.94, y1 = irisCY + Math.sin(a0) * irisR * 0.94;
        const x2 = irisCX + Math.cos(a1) * irisR * 0.94, y2 = irisCY + Math.sin(a1) * irisR * 0.94;
        const x3 = irisCX + Math.cos(a0 + 0.55) * holeR, y3 = irisCY + Math.sin(a0 + 0.55) * holeR;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
        ctx.fillStyle = '#202838'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 0.7; ctx.stroke();
      }
      const apG = ctx.createRadialGradient(irisCX, irisCY, 0, irisCX, irisCY, Math.max(2, holeR));
      apG.addColorStop(0, 'rgba(255, 224, 152, 0.42)');
      apG.addColorStop(1, 'rgba(245, 168, 66, 0.14)');
      ctx.beginPath(); ctx.arc(irisCX, irisCY, holeR, 0, Math.PI * 2);
      ctx.fillStyle = apG; ctx.fill();
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 1.1; ctx.stroke();

      ctx.font = `600 10px ${T.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = '#fde68a';
      ctx.fillText(`f/${liveAperture.toFixed(liveAperture < 4 ? 1 : 0)} · ${fmtShut(liveShutter)}`, irisCX, irisCY + irisR + 13);

      // 3. Luminous Focal-Length Frequency Comb (bottom half inside same obsidian chamber!)
      const fTop = 122, fPh = 94, fPadL = 28, fPadR = 10, fPw = w - fPadL - fPadR;
      const fData = O.focal;
      const maxF = Math.max(...fData.map(d => d.iph + d.ded));
      const fStep = fPw / fData.length, fBw = Math.max(2, fStep - 1.2);
      const sy = v => fTop + fPh - (Math.sqrt(v) / Math.sqrt(maxF)) * fPh;

      [0, 1000, 6000].forEach(v => {
        const y = sy(v);
        ctx.beginPath(); ctx.moveTo(fPadL, y); ctx.lineTo(fPadL + fPw, y);
        ctx.strokeStyle = v === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 0.8; ctx.stroke();
        ctx.font = `500 10px ${T.mono}`; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(182, 198, 224, 0.62)';
        ctx.fillText(v === 0 ? '0' : `${v / 1000}k`, fPadL - 5, y + 3);
      });

      const keyF = new Set([14, 24, 35, 48, 70, 85]);
      let lastX = -999;
      fData.forEach((d, i) => {
        const x = fPadL + i * fStep;
        const tot = d.iph + d.ded;
        const hTot = fTop + fPh - sy(tot);
        const hDed = tot ? hTot * (d.ded / tot) : 0;
        const hIph = hTot - hDed;
        const isSel = d.mm === selMm;
        if (isSel) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
          ctx.fillRect(x - 1, fTop, fBw + 2, fPh);
        }
        if (hIph > 0.4) {
          ctx.fillStyle = isSel ? '#68b0ff' : 'rgba(72, 148, 248, 0.82)';
          ctx.fillRect(x, fTop + fPh - hIph, fBw, hIph);
        }
        if (hDed > 0.4) {
          ctx.fillStyle = isSel ? '#ffc25c' : 'rgba(242, 166, 73, 0.90)';
          ctx.fillRect(x, fTop + fPh - hTot, fBw, hDed);
        }
        if (keyF.has(d.mm) && (x - lastX) > 24) {
          ctx.font = `${isSel ? '600' : '500'} 8.8px ${T.mono}`;
          ctx.textAlign = 'center';
          ctx.fillStyle = isSel ? '#ffffff' : 'rgba(182, 198, 224, 0.66)';
          ctx.fillText(`${d.mm}`, x + fBw * 0.5, fTop + fPh + 12);
          lastX = x;
        }
      });
      ctx.font = `400 10px ${T.mono}`; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(182, 198, 224, 0.55)';
      ctx.fillText(fitText(ctx, fPw, `35mm equiv (√n) · ${TOUCH ? 'tap' : 'hover'} bars to sweep FOV`, '35mm equiv (√n)'), fPadL + fPw, H - 7);
      ctx.restore();
    }

    function drawEVPlane() {
      const w = rW, H = PANEL_H;
      const T = readTheme(fig);
      const [GX, GY, SH_LO, SH_HI, AP_LO, AP_HI] = O.kde_dims;
      const kde = O.exp_kde[expMode] || { n: 0, cells: [] };
      const padL = 40, padR = 10, padT = 22, padB = 34;
      const pw = w - padL - padR, ph = H - padT - padB;
      const dpr = rightCanvas.width / Math.max(1, w);
      const ctx = rightCanvas.getContext('2d');
      if (!ctx) return;

      ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, H);
      const xSh = lsh => padL + ((lsh - SH_LO) / (SH_HI - SH_LO)) * pw;
      const yAp = lap => padT + ((lap - AP_LO) / (AP_HI - AP_LO)) * ph;

      ctx.font = `600 10px ${T.mono}`; ctx.fillStyle = 'rgba(224, 234, 250, 0.86)'; ctx.textAlign = 'left';
      ctx.fillText(fitText(ctx, w - 22, `ISO-EV EXPOSURE SCOPE · ${MODE_FULL[expMode].toUpperCase()} (${fmtInt(kde.n)})`, `${MODE_FULL[expMode].toUpperCase()} (${fmtInt(kde.n)})`), 11, 15);

      ctx.save();
      ctx.beginPath(); ctx.roundRect(padL, padT, pw, ph, 5); ctx.clip();
      ctx.fillStyle = 'rgba(8, 11, 18, 0.55)'; ctx.fillRect(padL, padT, pw, ph);

      // Diagonal Iso-EV Physics Lines. Their names are written last, on top of the dots.
      const evNames = [];
      [
        [15, 'EV 15 Sunny', 1.85],
        [11, 'EV 11 Cloud', 3.15],
        [6, 'EV 6 Indoor', 1.75],
        [0, 'EV 0 Night', 1.15],
        [-3, 'EV −3 Milky Way', 0.68],
      ].forEach(([ev, lbl, lapAnc]) => {
        const lsh0 = 2 * AP_LO - ev, lsh1 = 2 * AP_HI - ev;
        ctx.beginPath(); ctx.moveTo(xSh(lsh0), yAp(AP_LO)); ctx.lineTo(xSh(lsh1), yAp(AP_HI));
        ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 0.9; ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = `600 10px ${T.mono}`; ctx.textAlign = 'center';
        const half = ctx.measureText(lbl).width / 2 + 5;
        const tx = clamp(xSh(2 * lapAnc - ev), padL + half, padL + pw - half);
        const ty = clamp(yAp(lapAnc), padT + 13, padT + ph - 6);
        evNames.push([lbl, tx, ty - 3]);
      });

      // KDE thermal cloud
      const cw = pw / GX, ch = ph / GY;
      kde.cells.forEach(([gx, gy, dens, iso10]) => {
        const d = dens / 99, lIso = iso10 / 10;
        let rr, gg, bb;
        if (lIso <= 7.8) { rr = 66; gg = 152; bb = 248; }
        else if (lIso <= 10.4) { const t = (lIso - 7.8) / 2.6; rr = lerp(66, 240, t); gg = lerp(152, 168, t); bb = lerp(248, 66, t); }
        else { const t = clamp((lIso - 10.4) / 2.2, 0, 1); rr = lerp(240, 238, t); gg = lerp(168, 86, t); bb = lerp(66, 86, t); }
        const cx = padL + (gx + 0.5) * cw, cy = padT + (gy + 0.5) * ch;
        const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(cw, ch) * 1.45);
        gr.addColorStop(0, `rgba(${Math.round(rr)},${Math.round(gg)},${Math.round(bb)},${0.09 + d * 0.34})`);
        gr.addColorStop(1, `rgba(${Math.round(rr)},${Math.round(gg)},${Math.round(bb)},0)`);
        ctx.fillStyle = gr;
        ctx.fillRect(cx - cw * 1.5, cy - ch * 1.5, cw * 3, ch * 3);
      });

      // ALL 23,475 individual exposures!
      if (BIN) {
        const ptAlpha = expMode === 'astro' ? 0.88 : (expMode === 'all' ? 0.32 : 0.50);
        const ptSz = expMode === 'astro' ? 2.5 : 1.5;
        for (let k = 0; k < validExif.length; k++) {
          const i = validExif[k];
          if (!matchesMode(i)) continue;
          const lsh = decodeLog2Shut(BIN.shU8[i]);
          const lap = Math.log2(BIN.ap10[i] / 10);
          const lIso = BIN.isoU8[i] > 0 ? decodeLog2Iso(BIN.isoU8[i]) : 6.64;
          const jx = (((i * 2654435761) & 255) / 255 - 0.5) * 1.7;
          const jy = ((((i * 1597334677) >>> 8) & 255) / 255 - 0.5) * 1.7;
          const px = xSh(lsh) + jx, py = yAp(lap) + jy;
          if (px < padL || px > padL + pw || py < padT || py > padT + ph) continue;
          ctx.fillStyle = lIso <= 7.8
            ? `rgba(88, 168, 255, ${ptAlpha})`
            : (lIso <= 10.4 ? `rgba(246, 178, 72, ${ptAlpha})` : `rgba(248, 98, 92, ${Math.min(1, ptAlpha + 0.18)})`);
          ctx.fillRect(px - ptSz * 0.5, py - ptSz * 0.5, ptSz, ptSz);
        }
      }

      ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(11,15,24,0.94)'; ctx.fillStyle = '#eef3fb';
      evNames.forEach(([lbl, x, y]) => { ctx.strokeText(lbl, x, y); ctx.fillText(lbl, x, y); });

      // Live crosshair synced to mechanical iris on left!
      const hx = xSh(Math.log2(liveShutter)), hy = yAp(Math.log2(liveAperture));
      ctx.strokeStyle = 'rgba(255,255,255,0.52)'; ctx.lineWidth = 0.95; ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.moveTo(hx, padT); ctx.lineTo(hx, padT + ph); ctx.moveTo(padL, hy); ctx.lineTo(padL + pw, hy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2);
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(hx, hy, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.restore();

      // Axis ticks
      ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = 'rgba(186, 202, 228, 0.70)';
      ctx.textAlign = 'right';
      [1.4, 2.0, 2.8, 4.0, 5.6, 8.0, 11, 16].forEach(ap => {
        const y = yAp(Math.log2(ap));
        if (y >= padT + 4 && y <= padT + ph - 2) ctx.fillText(`f/${ap < 10 ? ap : Math.round(ap)}`, padL - 5, y + 3);
      });
      ctx.textAlign = 'center';
      [[-12, '1/4000'], [-9, '1/500'], [-6, '1/60'], [-2, '1/4'], [1, '2s'], [4, '16s']].forEach(([lsh, lbl]) => {
        const x = xSh(lsh);
        if (x >= padL + 10 && x <= padL + pw - 8) ctx.fillText(lbl, x, padT + ph + 13);
      });
      ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(182, 198, 224, 0.54)';
      ctx.fillText(fitText(ctx, pw, `${TOUCH ? 'Tap' : 'Hover'} exposure plane to move iris & preview a thumbnail`, `${TOUCH ? 'Tap' : 'Hover'} to move iris & preview`), padL + pw, H - 5);
      ctx.restore();
    }

    // Left focal comb hover/click sweeps optical bench FOV
    function handleBenchPtr(e) {
      const r = leftCanvas.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      if (my < 118) return;
      const fPadL = 28, fPw = lW - fPadL - 10;
      const idx = clamp(Math.floor(((mx - fPadL) / Math.max(1, fPw)) * O.focal.length), 0, O.focal.length - 1);
      const mm = O.focal[idx].mm;
      if (mm !== selMm) { selMm = mm; drawBench(); updateReadout(); }
    }
    leftCanvas.addEventListener('pointermove', handleBenchPtr);
    leftCanvas.addEventListener('click', handleBenchPtr);

    // Right EV scope hover snaps to real photograph + updates live iris diaphragm!
    function handleEVPtr(e) {
      const r = rightCanvas.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      const [GX, GY, SH_LO, SH_HI, AP_LO, AP_HI] = O.kde_dims;
      const padL = 40, padR = 10, padT = 22, padB = 34;
      const pw = rW - padL - padR, ph = PANEL_H - padT - padB;
      if (mx < padL || mx > padL + pw || my < padT || my > padT + ph) return;
      const lsh = SH_LO + ((mx - padL) / pw) * (SH_HI - SH_LO);
      const lap = AP_LO + ((my - padT) / ph) * (AP_HI - AP_LO);
      liveShutter = Math.pow(2, lsh);
      liveAperture = Math.pow(2, lap);

      // Snap nearest real photograph in matching exposure mode (strided scan < 0.8ms!)
      let best = -1, bd = 1.45;
      const step = validExif.length > 8000 && expMode === 'all' ? 3 : 1;
      for (let k = 0; k < validExif.length; k += step) {
        const i = validExif[k];
        if (!matchesMode(i)) continue;
        const dlsh = decodeLog2Shut(BIN.shU8[i]) - lsh;
        const dlap = (Math.log2(BIN.ap10[i] / 10) - lap) * 2.4;
        const d = dlsh * dlsh + dlap * dlap;
        if (d < bd) { bd = d; best = i; }
      }
      if (best >= 0) {
        hoverPhotoIdx = best;
        liveAperture = BIN.ap10[best] / 10;
        liveShutter = Math.pow(2, decodeLog2Shut(BIN.shU8[best]));
        liveIso = BIN.isoU8[best] > 0 ? Math.round(Math.pow(2, decodeLog2Iso(BIN.isoU8[best]))) : 100;
        if (BIN.fl[best] >= 12 && BIN.fl[best] <= 150) {
          const nearF = O.focal.reduce((a, b) => Math.abs(b.mm - BIN.fl[best]) < Math.abs(a.mm - BIN.fl[best]) ? b : a, O.focal[0]);
          selMm = nearF.mm;
        }
        const lensLut = (D.embedding && D.embedding.lens_lut) || [];
        const lensNm = lensLut[BIN.lensId[best]] || GEAR_NAMES[BIN.gear[best]];
        const mo = MONTHS[clamp(Math.floor(BIN.doy[best] / 30.5), 0, 11)];
        const evVal = (2 * Math.log2(liveAperture) - Math.log2(liveShutter)).toFixed(1);
        evMini.show(BIN, D, best, lensNm, `${mo} ${BIN.year[best]} · EV₁₀₀ ${evVal}`, fmtExifExposure(BIN, best), liveIso > 1600 ? '#f87171' : (liveIso > 200 ? '#fbbf24' : '#60a5fa'));
      } else {
        const kde = O.exp_kde[expMode] || { cells: [] };
        const gx = clamp(Math.floor(((mx - padL) / pw) * GX), 0, GX - 1);
        const gy = clamp(Math.floor(((my - padT) / ph) * GY), 0, GY - 1);
        const hitC = kde.cells.find(c => c[0] === gx && c[1] === gy);
        liveIso = hitC ? Math.round(Math.pow(2, hitC[3] / 10)) : Math.round(100 * Math.pow(2, clamp((12 - (2 * lap - lsh)) * 0.4, 0, 5)));
        evMini.hide();
      }
      drawBench(); drawEVPlane(); updateReadout();
    }
    rightCanvas.addEventListener('pointermove', handleEVPtr);
    rightCanvas.addEventListener('click', handleEVPtr);
    rightWrap.addEventListener('pointerleave', () => { hoverPhotoIdx = -1; evMini.hide(); });

    function resize() {
      lW = stageW(leftWrap); rW = stageW(rightWrap);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      leftCanvas.width = Math.round(lW * dpr); leftCanvas.height = Math.round(PANEL_H * dpr);
      leftCanvas.style.cssText = `display:block;width:${lW}px;height:${PANEL_H}px;`;
      rightCanvas.width = Math.round(rW * dpr); rightCanvas.height = Math.round(PANEL_H * dpr);
      rightCanvas.style.cssText = `display:block;width:${rW}px;height:${PANEL_H}px;`;
      drawBench(); drawEVPlane();
    }

    function updateReadout() {
      const ev = (2 * Math.log2(liveAperture) - Math.log2(liveShutter)).toFixed(1);
      const fd = O.focal.find(x => x.mm === selMm) || O.focal[0];
      ui.readout.innerHTML = `<span><strong>${fd.mm} mm</strong> (<span class="blue">${fmtInt(fd.iph)} iPhone</span> · <span class="amber">${fmtInt(fd.ded)} dedicated</span>) · Iris <strong>f/${liveAperture.toFixed(1)}</strong> · ${fmtShut(liveShutter)}</span><span><strong>EV₁₀₀ ${ev}</strong> · ISO ${fmtInt(liveIso)} · Top camera lens: ${esc(topGlass.name)} (${fmtInt(topGlass.count)})</span>`;
    }

    observeWidth(ui.stage, resize);
    resize(); updateReadout();

    return {
      act(cmd) {
        if (cmd.startsWith('exp-')) setMode(cmd.slice(4));
        else if (cmd.startsWith('focal-')) { selMm = Number(cmd.slice(6)); drawBench(); updateReadout(); }
      },
    };
  }

  /* =========================================================================
     FIGURE 6: Compact Celestial Time Observatory (365-Day Starfield + Live Drift
               Photo Proof + 24h Dual-Clock Dial + Atmospheric Solar Elevation)
     ========================================================================= */
  function buildClocks(fig, D, BIN) {
    const C = D.clocks;
    let view = 'analemma'; // 'analemma' | 'cases' | 'solar'
    let anaMode = 'drift'; // 'all' | 'drift' | 'astro' | 'scr'
    let selCase = 'fall2023';
    let fixed = false, fixT = 0, fixRaf = 0;
    let selSolar = 4;
    let hoverIdx = -1;

    const ui = makeShell(fig, [], []);
    ui.legend.innerHTML = '';
    const seg = makeSegmented([
      ['analemma', '365-Day Starfield'],
      ['cases', '3 Timezone Bugs'],
      ['solar', 'Solar Elevation'],
    ], 'analemma', setView, 'Clock forensics view');
    ui.legend.appendChild(seg.el);
    ui.actions.innerHTML = '';
    ui.actions.appendChild(makeInlineDots([
      ['blue', 'iPhone'],
      ['amber', 'Dedicated'],
      ['red', '360 Drift Flares'],
      ['teal', 'Long exposure (≥1s)'],
    ]));

    // Pre-bucket fast index pools for drift/astro/solar instant hover picking
    const driftIdxs = [], astroIdxs = [], solarIdxs = [];
    if (BIN) {
      for (let i = 0; i < BIN.n; i++) {
        if (BIN.drift[i] === 1) driftIdxs.push(i);
        if (BIN.astro[i] === 1) astroIdxs.push(i);
        if (BIN.solar[i] > 0) solarIdxs.push(i);
      }
    }

    function renderSubpills() {
      ui.sub.innerHTML = '';
      if (view === 'analemma') {
        ui.sub.hidden = false;
        [['drift', '360 Drift Flares'], ['all', 'All 25,515'], ['astro', 'Long exposures (≥1s)'], ['scr', 'Midnight Screens']].forEach(([k, lbl]) => {
          const b = h('button', '', lbl); b.type = 'button';
          b.setAttribute('aria-pressed', String(anaMode === k));
          b.addEventListener('click', () => { anaMode = k; hoverIdx = -1; renderSubpills(); draw(); });
          ui.sub.appendChild(b);
        });
      } else if (view === 'cases') {
        ui.sub.hidden = false;
        C.drift_cases.forEach(cs => {
          const b = h('button', '', cs.title.split('·')[0].trim() + ' (' + cs.title.split('(')[1]);
          b.type = 'button'; b.setAttribute('aria-pressed', String(cs.id === selCase));
          b.addEventListener('click', () => { selCase = cs.id; fixed = false; fixT = 0; renderSubpills(); draw(); });
          ui.sub.appendChild(b);
        });
        const fb = h('button', 'run', fixed ? '↺ Show Raw Bug' : '✓ Apply Clock Fix');
        fb.type = 'button'; fb.setAttribute('aria-pressed', String(fixed));
        fb.addEventListener('click', toggleFix);
        ui.sub.appendChild(fb);
      } else {
        ui.sub.hidden = true;
      }
    }

    function toggleFix() {
      fixed = !fixed;
      renderSubpills();
      if (reducedMotion) { fixT = fixed ? 1 : 0; draw(); return; }
      const target = fixed ? 1 : 0;
      const step = () => {
        fixT += (target - fixT) * 0.16;
        if (Math.abs(target - fixT) < 0.008) { fixT = target; draw(); fixRaf = 0; return; }
        draw();
        fixRaf = requestAnimationFrame(step);
      };
      if (fixRaf) cancelAnimationFrame(fixRaf);
      fixRaf = requestAnimationFrame(step);
    }

    function setView(v) {
      view = v; hoverIdx = -1;
      seg.set(v);
      renderSubpills();
      draw();
    }

    function draw() {
      const w = stageW(ui.stage);
      const compact = w < 520;
      const T = readTheme(fig);
      ui.stage.innerHTML = '';

      if (view === 'analemma') {
        const wrap = h('div', 'ph-obs-wrap');
        wrap.style.cursor = 'crosshair';
        const H = clamp(Math.round(w * 0.39), 248, 294);
        const padL = 38, padR = 12, padT = 24, padB = 22;
        const pw = w - padL - padR, ph = H - padT - padB;
        const canvas = document.createElement('canvas');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(H * dpr);
        canvas.style.cssText = `display:block;width:${w}px;height:${H}px;`;
        labelCanvas(canvas, `All ${fmtInt(BIN.n)} photos by month and local hour, with ${({ drift: '360 daylight exposures stamped between midnight and 5 am', all: 'every camera', astro: 'long exposures of one second or more', scr: 'screenshots' })[anaMode]} highlighted`);
        const mini = createMiniCard('');

        const xDoy = d => padL + (d / 365) * pw;
        const yHr = hr => padT + (hr / 24) * ph;
        const sunrise = d => 6.8 - 1.45 * Math.cos(((d - 172) / 365) * Math.PI * 2);
        const sunset = d => 18.6 + 1.75 * Math.cos(((d - 172) / 365) * Math.PI * 2);

        function paintAnalemma() {
          const ctx = canvas.getContext('2d');
          ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, H);

          ctx.beginPath();
          for (let d = 0; d <= 365; d += 5) { const x = xDoy(d), y = yHr(sunrise(d)); if (d === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
          for (let d = 365; d >= 0; d -= 5) ctx.lineTo(xDoy(d), yHr(sunset(d)));
          ctx.closePath();
          const skyG = ctx.createLinearGradient(0, yHr(5), 0, yHr(21));
          skyG.addColorStop(0, 'rgba(235, 162, 68, 0.14)');
          skyG.addColorStop(0.22, 'rgba(92, 154, 240, 0.16)');
          skyG.addColorStop(0.78, 'rgba(92, 154, 240, 0.16)');
          skyG.addColorStop(1, 'rgba(235, 162, 68, 0.16)');
          ctx.fillStyle = skyG; ctx.fill();

          [sunrise, sunset].forEach(fn => {
            ctx.beginPath();
            for (let d = 0; d <= 365; d += 5) { const x = xDoy(d), y = yHr(fn(d)); if (d === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
            ctx.strokeStyle = 'rgba(242, 182, 88, 0.44)'; ctx.lineWidth = 1.1; ctx.stroke();
          });

          ctx.fillStyle = 'rgba(229, 98, 92, 0.075)';
          ctx.fillRect(padL, padT, pw, yHr(5.5) - padT);

          const drawPass = pass => {
            for (let i = 0; i < BIN.n; i++) {
              const isD = BIN.drift[i] === 1, isA = BIN.astro[i] === 1;
              const g = BIN.gear[i], isScr = g === 4, isDed = g === 1 || g === 2 || g === 3;
              const isHot = (anaMode === 'drift' && isD) || (anaMode === 'astro' && isA) || (anaMode === 'scr' && isScr);
              if ((pass === 0 && isHot) || (pass === 1 && !isHot)) continue;
              const jitter = ((i * 2654435761) & 255) / 255 - 0.5;
              const px = xDoy(BIN.doy[i]);
              const py = yHr(clamp(BIN.hr[i] + 0.5 + jitter * 0.85, 0.1, 23.9));
              if (pass === 1) {
                ctx.fillStyle = anaMode === 'drift' ? 'rgba(248, 96, 90, 0.94)' : (anaMode === 'astro' ? 'rgba(72, 232, 206, 0.96)' : 'rgba(186, 174, 245, 0.85)');
                const sz = anaMode === 'scr' ? 2.1 : 3.2;
                ctx.beginPath(); ctx.arc(px, py, sz * 0.55, 0, Math.PI * 2); ctx.fill();
              } else {
                const alpha = anaMode === 'all' ? 0.34 : 0.11;
                ctx.fillStyle = isDed ? `rgba(242, 166, 73, ${alpha})` : (isScr ? `rgba(170, 178, 198, ${alpha})` : `rgba(88, 152, 248, ${alpha})`);
                ctx.fillRect(px - 0.7, py - 0.7, 1.5, 1.5);
              }
            }
          };
          drawPass(0);
          if (anaMode !== 'all') drawPass(1);

          if (hoverIdx >= 0) {
            const jitter = ((hoverIdx * 2654435761) & 255) / 255 - 0.5;
            const hx = xDoy(BIN.doy[hoverIdx]);
            const hy = yHr(clamp(BIN.hr[hoverIdx] + 0.5 + jitter * 0.85, 0.1, 23.9));
            ctx.beginPath(); ctx.arc(hx, hy, 6.5, 0, Math.PI * 2);
            ctx.strokeStyle = BIN.drift[hoverIdx] ? '#f87171' : '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
          }

          ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = 'rgba(225,232,245,0.66)';
          ctx.textAlign = 'right';
          [0, 6, 12, 18, 24].forEach(hVal => {
            const y = yHr(hVal);
            ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y);
            ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 0.8; ctx.stroke();
            ctx.fillText(hVal === 24 ? '12a' : fmtHr(hVal).replace(' ', ''), padL - 5, y + 3);
          });
          ctx.textAlign = 'center';
          MONTHS.forEach((m, mi) => {
            if (compact && mi % 2 === 1) return;
            ctx.fillText(m, xDoy(mi * 30.4 + 15), H - 7);
          });
          ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(248, 132, 122, 0.94)';
          ctx.fillText(fitText(ctx, pw, `0–5 AM NIGHT BAND · 360 DAYLIGHT-EXIF DRIFT FLARES · ${TOUCH ? 'TAP' : 'HOVER'} ANY DOT TO SEE ITS THUMBNAIL`, `0–5 AM · 360 DRIFT FLARES · ${TOUCH ? 'TAP' : 'HOVER'} TO INSPECT`, '0–5 AM · 360 DRIFT FLARES'), padL, 14);
          ctx.restore();
        }

        const pickStar = e => {
          const r = canvas.getBoundingClientRect();
          const mx = e.clientX - r.left, my = e.clientY - r.top;
          if (mx < padL || mx > padL + pw || my < padT || my > padT + ph) return;
          const pool = anaMode === 'drift' ? driftIdxs : (anaMode === 'astro' ? astroIdxs : null);
          let best = -1, bd = 26;
          if (pool && pool.length) {
            for (let k = 0; k < pool.length; k++) {
              const i = pool[k];
              const jitter = ((i * 2654435761) & 255) / 255 - 0.5;
              const d = Math.hypot(mx - xDoy(BIN.doy[i]), my - yHr(clamp(BIN.hr[i] + 0.5 + jitter * 0.85, 0.1, 23.9)));
              if (d < bd) { bd = d; best = i; }
            }
          } else {
            for (let i = 0; i < BIN.n; i += 3) {
              if (anaMode === 'scr' && BIN.gear[i] !== 4) continue;
              const jitter = ((i * 2654435761) & 255) / 255 - 0.5;
              const d = Math.hypot(mx - xDoy(BIN.doy[i]), my - yHr(clamp(BIN.hr[i] + 0.5 + jitter * 0.85, 0.1, 23.9)));
              if (d < bd) { bd = d; best = i; }
            }
          }
          if (best >= 0 && best !== hoverIdx) {
            hoverIdx = best;
            const mo = MONTHS[clamp(Math.floor(BIN.doy[best] / 30.5), 0, 11)];
            const hrLbl = fmtHr(BIN.hr[best]);
            const tag = BIN.drift[best] ? 'BRIGHT DAYLIGHT DRIFT' : (BIN.astro[best] ? 'LONG EXPOSURE (≥1s)' : GEAR_NAMES[BIN.gear[best]]);
            mini.show(BIN, D, best, `${hrLbl} · ${mo} ${BIN.year[best]}`, tag, fmtExifExposure(BIN, best) || `Aes ${(BIN.aes[best] / 255).toFixed(2)}`, BIN.drift[best] ? '#f87171' : (BIN.astro[best] ? '#48e8ce' : '#60a5fa'));
            paintAnalemma();
          }
        };
        canvas.addEventListener('pointermove', pickStar);
        canvas.addEventListener('click', pickStar);
        wrap.addEventListener('pointerleave', () => { hoverIdx = -1; mini.hide(); paintAnalemma(); });

        paintAnalemma();
        wrap.append(canvas, mini.el);
        ui.stage.appendChild(wrap);
        ui.readout.innerHTML = `<span><strong>365-Day Solar Starfield</strong> · All ${fmtInt(BIN.n)} photos over sunrise/sunset twilight arcs</span><span><span class="red">360 daylight-EXIF clock-drift shots</span> pierce 0–5 am vs <span class="teal">39 dedicated-camera long exposures (≥1s)</span></span>`;

      } else if (view === 'cases') {
        // Obsidian Dual-Clock 24h Dial + Animated Phase-Shift Histogram!
        const cs = C.drift_cases.find(x => x.id === selCase) || C.drift_cases[0];
        const wrap = h('div', 'ph-obs-wrap');
        wrap.style.cursor = 'pointer';
        const H = compact ? 228 : 244;
        const canvas = document.createElement('canvas');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(H * dpr);
        canvas.style.cssText = `display:block;width:${w}px;height:${H}px;`;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);

        ctx.font = `600 10px ${T.mono}`; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(232, 240, 252, 0.88)';
        ctx.fillText(fitText(ctx, w - 24, cs.title.toUpperCase(), cs.title.split('·')[0].trim().toUpperCase()), 12, 16);
        labelCanvas(canvas, `${cs.title}. Photos per hour of day, iPhone against the drifting camera, ${fixed ? 'after' : 'before'} the clock fix`);

        // Left: 24-Hour Celestial Analog Dial (desktop)
        const dialW = compact ? 0 : Math.min(220, Math.round(w * 0.30));
        if (dialW > 0) {
          const cx = dialW * 0.5 + 8, cy = H * 0.54, R = Math.min(dialW * 0.37, 74);
          ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();
          // 0-5 AM sleep sector on dial (top-right from 12am = -PI/2)
          ctx.beginPath(); ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + (5.5 / 24) * Math.PI * 2);
          ctx.closePath(); ctx.fillStyle = 'rgba(242, 92, 86, 0.14)'; ctx.fill();

          const maxI = Math.max(1, ...cs.iphone), maxC = Math.max(1, ...cs.camera);
          for (let hr = 0; hr < 24; hr++) {
            const a0 = -Math.PI / 2 + (hr / 24) * Math.PI * 2;
            const a1 = -Math.PI / 2 + ((hr + 0.85) / 24) * Math.PI * 2;
            if (cs.iphone[hr] > 0) {
              ctx.beginPath(); ctx.arc(cx, cy, R + 4, a0, a1);
              ctx.strokeStyle = `rgba(88, 168, 255, ${0.22 + (cs.iphone[hr] / maxI) * 0.76})`;
              ctx.lineWidth = 5; ctx.stroke();
            }
            if (cs.camera[hr] > 0) {
              const sHr = ((hr + cs.shift_h * fixT) % 24 + 24) % 24;
              const ca0 = -Math.PI / 2 + (sHr / 24) * Math.PI * 2;
              const ca1 = -Math.PI / 2 + ((sHr + 0.85) / 24) * Math.PI * 2;
              ctx.beginPath(); ctx.arc(cx, cy, R - 8, ca0, ca1);
              ctx.strokeStyle = fixT > 0.6
                ? `rgba(68, 214, 192, ${0.28 + (cs.camera[hr] / maxC) * 0.72})`
                : `rgba(246, 114, 88, ${0.28 + (cs.camera[hr] / maxC) * 0.72})`;
              ctx.lineWidth = 6.5; ctx.stroke();
            }
          }
          ctx.font = `600 10px ${T.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(210, 224, 246, 0.74)';
          [[0, '12a'], [6, '6a'], [12, '12p'], [18, '6p']].forEach(([hr, lbl]) => {
            const a = -Math.PI / 2 + (hr / 24) * Math.PI * 2;
            ctx.fillText(lbl, cx + Math.cos(a) * (R + 16), cy + Math.sin(a) * (R + 16) + 3);
          });
          ctx.font = `600 12px ${T.mono}`;
          ctx.fillStyle = fixT > 0.6 ? '#48e8ce' : '#f87171';
          const rawShift = -cs.shift_h * (1 - fixT);
          const curShift = Number.isInteger(cs.shift_h) ? Math.round(rawShift) : Math.round(rawShift * 10) / 10;
          ctx.fillText(curShift === 0 ? 'SYNCED' : `${curShift > 0 ? '+' : '−'}${Math.abs(curShift)}h`, cx, cy + 4);
          ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = 'rgba(200, 214, 238, 0.62)';
          ctx.fillText(fixT > 0.6 ? 'LOCAL TIME' : 'CLOCK DRIFT', cx, cy + 16);
        }

        // Right: Obsidian 24-Hour Sliding Histogram
        const padL = dialW + 34, padR = 14, topY = 30, botY = 26;
        const pw = w - padL - padR, ph = H - topY - botY;
        const maxV = Math.max(1, ...cs.iphone, ...cs.camera);
        const step = pw / 24, bw = Math.max(3.5, step * 0.40);

        ctx.fillStyle = 'rgba(242, 92, 86, 0.11)';
        ctx.fillRect(padL, topY, step * 6, ph);

        [0, Math.round(maxV / 2), maxV].forEach(v => {
          const y = topY + ph - (v / maxV) * ph;
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y);
          ctx.strokeStyle = v === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.07)';
          ctx.lineWidth = 0.8; ctx.stroke();
          ctx.font = `500 10px ${T.mono}`; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(194, 210, 236, 0.64)';
          ctx.fillText(String(v), padL - 5, y + 3);
        });

        for (let hr = 0; hr < 24; hr++) {
          const x = padL + hr * step;
          const hRef = (cs.iphone[hr] / maxV) * ph;
          if (hRef > 0.5) {
            ctx.fillStyle = 'rgba(88, 168, 255, 0.80)';
            ctx.beginPath(); ctx.roundRect(x + 1, topY + ph - hRef, bw, hRef, 1.5); ctx.fill();
          }
          if (hr % 3 === 0) {
            ctx.font = `500 10px ${T.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(194, 210, 236, 0.66)';
            ctx.fillText(fmtHr(hr).replace(' ', ''), x + step * 0.5, topY + ph + 14);
          }
        }
        for (let hr = 0; hr < 24; hr++) {
          if (!cs.camera[hr]) continue;
          const shiftedHr = ((hr + cs.shift_h * fixT) % 24 + 24) % 24;
          const x = padL + shiftedHr * step + bw + 2;
          const hCam = (cs.camera[hr] / maxV) * ph;
          const hBr = (cs.bright[hr] / maxV) * ph;
          ctx.fillStyle = fixT > 0.6 ? 'rgba(68, 214, 192, 0.76)' : 'rgba(242, 166, 73, 0.78)';
          ctx.beginPath(); ctx.roundRect(x, topY + ph - hCam, bw, hCam, 1.5); ctx.fill();
          if (hBr > 0.5) {
            ctx.fillStyle = fixT > 0.6 ? 'rgba(72, 232, 206, 0.94)' : 'rgba(248, 92, 86, 0.94)';
            ctx.beginPath(); ctx.roundRect(x, topY + ph - hBr, bw, hBr, 1.5); ctx.fill();
          }
        }

        ctx.font = `600 10px ${T.mono}`; ctx.textAlign = 'left';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(11,14,20,0.92)'; ctx.strokeText('0–5 AM SLEEP BAND', padL + 4, topY + 11);
        ctx.fillStyle = '#f87171'; ctx.fillText('0–5 AM SLEEP BAND', padL + 4, topY + 11);

        canvas.addEventListener('click', toggleFix);
        wrap.appendChild(canvas);
        ui.stage.appendChild(wrap);
        ui.readout.innerHTML = `<span><strong>${esc(cs.title)}</strong> — ${esc(cs.note)}</span><span>${fixed ? '<span class="teal">Clock offset corrected: dial & bars lock onto daylight!</span>' : `${TAP} ${compact ? 'the bars' : 'dial'} or <strong>Apply Clock Fix</strong> to rotate drifted camera into local time`}</span>`;

      } else {
        // Atmospheric Multi-Stop Sky Gradient Solar Elevation Scope (ALL 15,277 GPS photos + Real Photo Hover!)
        const sol = C.solar;
        const wrap = h('div', 'ph-obs-wrap');
        wrap.style.cursor = 'crosshair';
        const H = clamp(Math.round(w * 0.39), 244, 286);
        const padL = 38, padR = 12, padT = 24, padB = 26;
        const pw = w - padL - padR, ph = H - padT - padB;
        const canvas = document.createElement('canvas');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(H * dpr);
        canvas.style.cssText = `display:block;width:${w}px;height:${H}px;`;
        const mini = createMiniCard('left');
        labelCanvas(canvas, `${fmtInt(solarIdxs.length)} geotagged photos by sun elevation and Apple aesthetic score. The mean rises from 0.373 at night to 0.489 with the sun 6 to 20 degrees up, then dips to 0.472`);

        const DEG_LO = -60, DEG_HI = 85;
        const xDeg = d => padL + ((clamp(d, DEG_LO, DEG_HI) - DEG_LO) / (DEG_HI - DEG_LO)) * pw;
        const yAes = a => padT + ph - clamp(a, 0, 1) * ph;

        function paintSolar() {
          const ctx = canvas.getContext('2d');
          ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, H);

          // True atmospheric sky gradient from -60° midnight -> 0° golden horizon -> +85° zenith blue!
          const sky = ctx.createLinearGradient(padL, 0, padL + pw, 0);
          sky.addColorStop(0.0, 'rgba(9, 13, 28, 0.72)');
          sky.addColorStop(0.32, 'rgba(26, 36, 78, 0.56)');
          sky.addColorStop(0.415, 'rgba(235, 138, 52, 0.26)');
          sky.addColorStop(0.50, 'rgba(246, 182, 74, 0.18)');
          sky.addColorStop(0.75, 'rgba(48, 118, 212, 0.18)');
          sky.addColorStop(1.0, 'rgba(38, 92, 178, 0.14)');
          ctx.fillStyle = sky; ctx.fillRect(padL, padT, pw, ph);

          [[-12], [-6], [0], [6], [20]].forEach(([deg]) => {
            const x = xDeg(deg);
            ctx.beginPath(); ctx.setLineDash(deg === 0 ? [4, 3] : [2, 3]);
            ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph);
            ctx.strokeStyle = deg === 0 ? 'rgba(246, 190, 88, 0.68)' : 'rgba(255,255,255,0.12)';
            ctx.lineWidth = deg === 0 ? 1.3 : 0.8; ctx.stroke(); ctx.setLineDash([]);
          });
          [[-40, '−40° Night'], [-12, '−12°'], [0, '0° Horizon'], [20, '+20°'], [60, '+60° Noon']].forEach(([deg, lbl]) => {
            if (compact && (deg === -12 || deg === 20)) return;
            ctx.font = `500 10px ${T.mono}`; ctx.textAlign = 'center';
            ctx.fillStyle = deg === 0 ? 'rgba(248, 200, 108, 0.94)' : 'rgba(216, 226, 244, 0.62)';
            ctx.fillText(lbl, xDeg(deg), padT + ph + 14);
          });
          [0, 0.25, 0.5, 0.75, 1.0].forEach(v => {
            const y = yAes(v);
            ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y);
            ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 0.8; ctx.stroke();
            ctx.font = `500 10px ${T.mono}`; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(216, 226, 244, 0.60)';
            ctx.fillText(v.toFixed(2), padL - 5, y + 3);
          });

          for (let k = 0; k < solarIdxs.length; k++) {
            const i = solarIdxs[k];
            const deg = decodeSolarDeg(BIN.solar[i]);
            const g = BIN.gear[i];
            const isDed = g === 1 || g === 2 || g === 3;
            ctx.fillStyle = isDed ? 'rgba(248, 182, 74, 0.64)' : 'rgba(92, 162, 252, 0.26)';
            ctx.fillRect(xDeg(deg) - 0.75, yAes(BIN.aes[i] / 255) - 0.75, 1.6, 1.6);
          }

          const bandCenters = [-30, -9, -3, 3, 13, 48];
          const curvePts = sol.map((s, i) => [xDeg(bandCenters[i]), yAes(s.avg_aes), s]);
          ctx.beginPath();
          curvePts.forEach(([cx, cy], i) => { if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy); });
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.4; ctx.stroke();
          const valBoxes = [];
          curvePts.forEach(([cx, cy, s], i) => {
            ctx.beginPath(); ctx.arc(cx, cy, i === selSolar ? 5.2 : 3.8, 0, Math.PI * 2);
            ctx.fillStyle = i === selSolar ? '#ffffff' : '#fbbf24'; ctx.fill();
            ctx.strokeStyle = '#0c1018'; ctx.lineWidth = 1.5; ctx.stroke();
          });
          curvePts.forEach(([cx, cy, s], i) => {
            ctx.font = `600 10px ${T.mono}`; ctx.textAlign = 'center';
            ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(11,14,20,0.92)';
            const half = ctx.measureText(s.avg_aes.toFixed(3)).width / 2 + 2;
            // The curve climbs steeply between the second and fourth point: the low one is labeled below, the next ones above.
            const ly = (i === 1 ? [16, 30, -9, -23] : i === 3 ? [-23, -9, 16, 30, -37, 44] : [-9, -23, 16, 30, -37, 44]).map(o => cy + o)
              .find(y => !valBoxes.some(b => cx - half < b[1] && cx + half > b[0] && Math.abs(y - b[2]) < 14)) ?? cy - 47;
            valBoxes.push([cx - half, cx + half, ly]);
            ctx.strokeText(s.avg_aes.toFixed(3), cx, ly);
            ctx.fillStyle = '#fde68a'; ctx.fillText(s.avg_aes.toFixed(3), cx, ly);
          });

          if (hoverIdx >= 0) {
            const hx = xDeg(decodeSolarDeg(BIN.solar[hoverIdx]));
            const hy = yAes(BIN.aes[hoverIdx] / 255);
            ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2);
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
          }

          ctx.font = `600 10px ${T.mono}`; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(248, 204, 114, 0.92)';
          ctx.fillText(fitText(ctx, pw, `ALL ${fmtInt(solarIdxs.length)} GPS PHOTOS · SOLAR ELEVATION vs APPLE AESTHETIC · ${TOUCH ? 'TAP' : 'HOVER'} TO INSPECT`, `${fmtInt(solarIdxs.length)} GPS PHOTOS · SUN ANGLE vs AESTHETIC`, `${fmtInt(solarIdxs.length)} PHOTOS · SUN vs AESTHETIC`), padL, 14);
          ctx.restore();
        }

        const pickSol = e => {
          const r = canvas.getBoundingClientRect();
          const mx = e.clientX - r.left, my = e.clientY - r.top;
          if (mx < padL || mx > padL + pw || my < padT || my > padT + ph) return;
          let best = -1, bd = 24;
          for (let k = 0; k < solarIdxs.length; k += 2) {
            const i = solarIdxs[k];
            const d = Math.hypot(mx - xDeg(decodeSolarDeg(BIN.solar[i])), my - yAes(BIN.aes[i] / 255));
            if (d < bd) { bd = d; best = i; }
          }
          if (best >= 0 && best !== hoverIdx) {
            hoverIdx = best;
            const deg = decodeSolarDeg(BIN.solar[best]);
            const mo = MONTHS[clamp(Math.floor(BIN.doy[best] / 30.5), 0, 11)];
            mini.show(BIN, D, best, `Sun ${deg >= 0 ? '+' : ''}${deg.toFixed(1)}° · Aes ${(BIN.aes[best] / 255).toFixed(2)}`, `${mo} ${BIN.year[best]} · ${GEAR_NAMES[BIN.gear[best]]}`, fmtExifExposure(BIN, best) || fmtHr(BIN.hr[best]), deg >= 0 && deg <= 20 ? '#fbbf24' : '#60a5fa');
            paintSolar();
          }
        };
        canvas.addEventListener('pointermove', pickSol);
        canvas.addEventListener('click', pickSol);
        wrap.addEventListener('pointerleave', () => { hoverIdx = -1; mini.hide(); paintSolar(); });

        paintSolar();
        wrap.append(canvas, mini.el);
        ui.stage.appendChild(wrap);
        ui.readout.innerHTML = `<span><strong>All ${fmtInt(solarIdxs.length)} GPS photos plotted</strong> · Peak at <strong>Low Sun 6–20° (0.489)</strong> & Golden Hour (0.484)</span><span>Dips at Night (0.373) & harsh midday High Sun (0.472)</span>`;
      }
    }

    renderSubpills();
    observeWidth(ui.stage, draw);
    draw();

    return {
      act(cmd) {
        if (cmd === 'toggle-drift') { anaMode = 'drift'; setView('analemma'); }
        else if (cmd === 'view-astro') { anaMode = 'astro'; setView('analemma'); }
        else if (cmd === 'case-aug2020') { selCase = 'aug2020'; fixed = false; fixT = 0; setView('cases'); }
        else if (cmd === 'case-fall2023') { selCase = 'fall2023'; fixed = false; fixT = 0; setView('cases'); }
        else if (cmd === 'case-tibet2021') { selCase = 'tibet2021'; fixed = false; fixT = 0; setView('cases'); }
        else if (cmd === 'view-solar') { selSolar = 4; setView('solar'); }
      },
    };
  }

  /* =========================================================================
     FIGURE 7: Real-Photo Portal Gravitational Constellation (1.25M Vision Tags)
     ========================================================================= */
  function buildVision(fig, D, BIN) {
    const V = D.vision;
    const allTags = V.all_tags || [];
    let view = 'constellation'; // 'constellation' | 'all' | 'census'
    let selTag = 'Milky Way';

    const ui = makeShell(fig, [], []);
    ui.legend.innerHTML = '';
    const seg = makeSegmented([
      ['constellation', 'Photo Constellation'],
      ['all', `All ${allTags.length} Tags`],
      ['census', 'Faces, OCR & Stickers'],
    ], 'constellation', setView, 'Apple Vision view');
    ui.legend.appendChild(seg.el);
    ui.actions.innerHTML = '';
    ui.actions.appendChild(makeInlineDots([
      ['amber', 'Dedicated Pole'],
      ['blue', 'iPhone Pole'],
      ['teal', 'Orb = √Photos'],
    ]));

    function setView(v) {
      view = v;
      seg.set(v);
      // The key belongs to the two dot views; the third colors its bars by something else.
      ui.actions.style.visibility = v === 'census' ? 'hidden' : '';
      draw();
    }

    let redrawFn = null;
    onThumbReady(() => { if (redrawFn) redrawFn(); });

    function draw() {
      const w = stageW(ui.stage);
      const compact = w < 520;
      const T = readTheme(fig);
      ui.stage.innerHTML = '';
      ui.extra.innerHTML = '';
      redrawFn = null;

      if (view === 'constellation') {
        const H = compact ? 344 : 368;
        const bottomSafe = 64; // leaves crisp room for bottom-center 3-photo frosted strip!
        const wrap = h('div', 'ph-obs-wrap');
        wrap.style.cursor = 'pointer';
        const canvas = document.createElement('canvas');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(H * dpr);
        canvas.style.cssText = `display:block;width:${w}px;height:${H}px;`;

        labelCanvas(canvas, `Vision tags pulled left toward dedicated cameras or right toward iPhone. Strongest: Milky Way, about 157 times more common on dedicated cameras, and Selfie, about 69 times more common on iPhone`);

        const midX = w * 0.5, poleY = (H - bottomSafe) * 0.52;
        const leftPoleX = w * 0.24, rightPoleX = w * 0.76;
        const perSide = compact ? 6 : 14;
        const dedItems = V.ded_skew.slice(0, perSide);
        const iphItems = V.iph_skew.slice(0, perSide);
        const items = [...dedItems, ...iphItems];
        const maxCnt = Math.max(...items.map(x => x.ded + x.iph));

        const placeSide = (arr, isDed) => {
          const minL = Math.min(...arr.map(x => Math.abs(x.log2)));
          const maxL = Math.max(...arr.map(x => Math.abs(x.log2)));
          const spanL = Math.max(0.5, maxL - minL);
          const rows = 4;
          const usableH = H - bottomSafe - 66;
          return arr.map((d, rank) => {
            if (compact) {
              // A fixed grid, strongest skew on the outside, so every label has its own cell.
              const cellW = (midX - 8) / 2, col = rank % 2;
              const off = 4 + (col + 0.5) * cellW;
              return {
                d, isDed, x: isDed ? off : w - off,
                y: 48 + (Math.floor(rank / 2) + (col ? 0.42 : 0)) * ((H - bottomSafe - 66) / 3),
                r: clamp(10 + Math.sqrt((d.ded + d.iph) / maxCnt) * 9, 10, 19),
              };
            }
            const tMag = (Math.abs(d.log2) - minL) / spanL;
            const tRank = 1 - rank / Math.max(1, arr.length - 1);
            const t = 0.55 * tMag + 0.45 * tRank;
            const targetX = isDed ? lerp(midX - 52, 50, t) : lerp(midX + 52, w - 50, t);
            const rowSlot = ((rank * 3) % rows) + 0.5;
            const colJitter = (rank % 2 ? 1 : -1) * 10;
            const targetY = clamp(36 + (rowSlot / rows) * usableH + colJitter, 38, H - bottomSafe - 24);
            const rad = clamp(10 + Math.sqrt((d.ded + d.iph) / maxCnt) * (compact ? 11 : 14), 10, 23);
            return { d, isDed, x: targetX, y: targetY, r: rad };
          });
        };
        const nodes = [...placeSide(dedItems, true), ...placeSide(iphItems, false)];

        for (let iter = 0; iter < (compact ? 0 : 65); iter++) {
          for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
              const a = nodes[i], b = nodes[j];
              const dx = b.x - a.x, dy = b.y - a.y;
              const minX = a.r + b.r + (compact ? 26 : 36);
              const minY = a.r + b.r + (compact ? 20 : 22);
              const nx = dx / minX, ny = dy / minY;
              const d2 = nx * nx + ny * ny;
              if (d2 < 1.0 && d2 > 1e-6) {
                const dist = Math.sqrt(d2);
                const push = (1 - dist) * 0.34;
                const px = (nx / dist) * minX * push * 0.38;
                const py = (ny / dist) * minY * push * 0.55;
                a.x -= px; a.y -= py; b.x += px; b.y += py;
              }
            }
            const n = nodes[i];
            n.y = clamp(n.y, n.r + 28, H - bottomSafe - n.r - 18);
            n.x = n.isDed ? clamp(n.x, n.r + 34, midX - n.r - 30) : clamp(n.x, midX + n.r + 30, w - n.r - 34);
          }
        }

        // Compact floating dark glass 3-photo specimen strip at bottom center!
        const strip = h('div', 'ph-filmstrip dark');
        const stripLbl = h('span', 'fs-lbl', '');
        const stripThumbs = h('div', 'fs-thumbs');
        const stripCvs = Array.from({ length: 3 }, () => {
          const c = document.createElement('canvas'); c.width = 76; c.height = 76; c.setAttribute('aria-hidden', 'true');
          stripThumbs.appendChild(c); return c;
        });
        const stripMeta = h('span', 'fs-meta', '');
        strip.append(stripLbl, stripThumbs, stripMeta);

        function paintConstellation() {
          const ctx = canvas.getContext('2d');
          ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, H);

          ctx.beginPath(); ctx.setLineDash([4, 4]);
          ctx.moveTo(midX, 22); ctx.lineTo(midX, H - bottomSafe - 6);
          ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);

          [[leftPoleX, 'rgba(232, 152, 58, 0.16)', 'DEDICATED CAMERA POLE'], [rightPoleX, 'rgba(82, 148, 246, 0.16)', 'iPHONE POLE']].forEach(([px, col, lbl]) => {
            const g = ctx.createRadialGradient(px, poleY, 4, px, poleY, (H - bottomSafe) * 0.48);
            g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g; ctx.fillRect(px - 220, 0, 440, H - bottomSafe);
            ctx.font = `600 10px ${T.mono}`; ctx.fillStyle = 'rgba(232, 238, 248, 0.72)'; ctx.textAlign = 'center';
            ctx.fillText(fitText(ctx, midX - 12, lbl, lbl.replace('DEDICATED CAMERA', 'DEDICATED'), lbl.split(' ')[0]), px, 16);
          });

          nodes.forEach(n => {
            const isSel = n.d.label === selTag;
            const px = n.isDed ? leftPoleX : rightPoleX;
            ctx.beginPath();
            ctx.moveTo(px, poleY);
            ctx.quadraticCurveTo((px + n.x) * 0.5, poleY + (n.y - poleY) * 0.35, n.x, n.y);
            ctx.strokeStyle = n.isDed
              ? `rgba(245, 174, 72, ${isSel ? 0.88 : 0.15})`
              : `rgba(88, 164, 255, ${isSel ? 0.88 : 0.15})`;
            ctx.lineWidth = isSel ? 2.2 : 0.9;
            ctx.stroke();
          });

          const labelBoxes = [];
          const sorted = [...nodes].sort((a, b) => (a.d.label === selTag ? 1 : 0) - (b.d.label === selTag ? 1 : 0));
          sorted.forEach(n => {
            const isSel = n.d.label === selTag;
            const col = n.isDed ? '#f3ad4a' : '#58a4ff';
            const r = isSel ? n.r + 3.5 : n.r;
            const sampleIdx = (n.d.samples && n.d.samples.length) ? n.d.samples[0] : -1;

            // Soft outer aura on selected orb
            if (isSel) {
              const aura = ctx.createRadialGradient(n.x, n.y, r * 0.8, n.x, n.y, r + 11);
              aura.addColorStop(0, rgba(col, 0.55)); aura.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.beginPath(); ctx.arc(n.x, n.y, r + 11, 0, Math.PI * 2); ctx.fillStyle = aura; ctx.fill();
            }

            // Circular real-photo portal inside every orb!
            ctx.save();
            ctx.beginPath(); ctx.arc(n.x, n.y, r - 1.2, 0, Math.PI * 2); ctx.clip();
            if (sampleIdx >= 0 && window.__phThumb) {
              window.__phThumb.drawAt(ctx, sampleIdx, n.x - r, n.y - r, r * 2, r * 2, isSel);
              // Subtle pole color glaze so hemispheres stay visually unified while photos shine crisp!
              ctx.fillStyle = rgba(col, isSel ? 0.06 : 0.18);
              ctx.fillRect(n.x - r, n.y - r, r * 2, r * 2);
            } else {
              const gr = ctx.createRadialGradient(n.x - r * 0.25, n.y - r * 0.25, 1, n.x, n.y, r);
              gr.addColorStop(0, isSel ? '#ffffff' : col);
              gr.addColorStop(1, rgba(col, isSel ? 0.95 : 0.52));
              ctx.fillStyle = gr; ctx.fillRect(n.x - r, n.y - r, r * 2, r * 2);
            }
            ctx.restore();

            ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
            ctx.strokeStyle = isSel ? '#ffffff' : col;
            ctx.lineWidth = isSel ? 2.4 : 1.5; ctx.stroke();

            const mag = Math.max(n.d.ratio, 1 / n.d.ratio);
            const shortTag = zhT(n.d.label
              .replace('Aeolian Landform', 'Aeolian')
              .replace('Medieval Architecture', 'Medieval')
              .replace('Consumer Electronics', 'Electronics')
              .replace('Basketball Player', 'Bball Player')
              .replace('Personal Computer', 'Computer')
              .replace('Historic Site', 'Historic'));
            const lbl = `${shortTag.length > 13 ? shortTag.slice(0, 12) + '…' : shortTag} ${mag >= 10 ? Math.round(mag) : mag.toFixed(1)}×`;
            ctx.font = `${isSel ? '600 10.2px' : '500 9px'} ${T.sans}`;
            const tw = ctx.measureText(lbl).width;
            const tryYs = [n.y + r + 10.5, n.y - r - 5];
            for (const ly of tryYs) {
              const bx = [n.x - tw * 0.5 - 2, ly - 9, n.x + tw * 0.5 + 2, ly + 2];
              if (isSel || !labelBoxes.some(b => bx[0] < b[2] && bx[2] > b[0] && bx[1] < b[3] && bx[3] > b[1])) {
                labelBoxes.push(bx);
                ctx.textAlign = 'center';
                ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(8, 12, 20, 0.94)'; ctx.strokeText(lbl, n.x, ly);
                ctx.fillStyle = isSel ? '#ffffff' : 'rgba(236, 240, 248, 0.90)'; ctx.fillText(lbl, n.x, ly);
                break;
              }
            }
          });
          ctx.restore();

          // Update bottom 3-photo strip & readout
          const cur = items.find(x => x.label === selTag) || items[0];
          const mag = Math.max(cur.ratio, 1 / cur.ratio);
          stripLbl.textContent = `${cur.label}`;
          const samps = cur.samples || [];
          stripCvs.forEach((cv, k) => {
            const c2 = cv.getContext('2d');
            c2.clearRect(0, 0, 76, 76);
            if (samps[k] !== undefined && window.__phThumb) window.__phThumb.draw(c2, samps[k], 76);
            else { c2.fillStyle = '#1d2432'; c2.fillRect(0, 0, 76, 76); }
          });
          stripMeta.textContent = compact
            ? `${mag.toFixed(1)}× · Aes ${cur.avg_aes.toFixed(2)}`
            : `${mag.toFixed(1)}× ${cur.log2 >= 0 ? 'Dedicated' : 'iPhone'} · ${fmtInt(cur.ded + cur.iph)} photos · Aes ${cur.avg_aes.toFixed(2)}`;
          ui.readout.innerHTML = `<span><strong>${esc(cur.label)}</strong> · ${fmtInt(cur.ded)} dedicated (${cur.ded_pct}%) vs ${fmtInt(cur.iph)} iPhone (${cur.iph_pct}%)</span><span><span class="${cur.log2 >= 0 ? 'amber' : 'blue'}">${mag.toFixed(1)}× skew</span> (rate per photo, +1 to each count) · avg aesthetic ${cur.avg_aes.toFixed(2)}</span>`;
        }

        const pickOrb = e => {
          const r = canvas.getBoundingClientRect();
          const mx = e.clientX - r.left, my = e.clientY - r.top;
          let best = null, bd = 28;
          nodes.forEach(n => { const d = Math.hypot(mx - n.x, my - n.y); if (d < Math.max(n.r + 6, bd)) { bd = d; best = n.d.label; } });
          if (best && best !== selTag) { selTag = best; paintConstellation(); }
        };
        canvas.addEventListener('pointermove', pickOrb);
        canvas.addEventListener('click', pickOrb);

        redrawFn = paintConstellation;
        paintConstellation();
        wrap.append(canvas, strip);
        ui.stage.appendChild(wrap);

      } else if (view === 'all') {
        const H = compact ? 286 : 312;
        const padL = 38, padR = 14, padT = 24, padB = 26;
        const pw = w - padL - padR, ph = H - padT - padB;
        const wrap = h('div', 'ph-obs-wrap');
        wrap.style.cursor = 'crosshair';
        const canvas = document.createElement('canvas');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(H * dpr);
        canvas.style.cssText = `display:block;width:${w}px;height:${H}px;`;
        const mini = createMiniCard(compact ? 'low-left' : 'top-right');
        labelCanvas(canvas, `${allTags.length} Vision tags by camera skew, from iPhone on the right to dedicated cameras on the left, and by average aesthetic score`);

        const maxL = Math.max(7.4, ...allTags.map(t => Math.abs(t[3])));
        const maxN = Math.max(1, ...allTags.map(t => t[1] + t[2]));
        const xSk = l2 => padL + ((maxL - l2) / (2 * maxL)) * pw;
        const yAe = a => padT + ph - ((clamp(a, 0.20, 0.72) - 0.20) / 0.52) * ph;
        const pts = allTags.map(t => {
          const [lbl, ded, iph, l2, aes, sampleIdx] = t;
          const r = clamp(2.8 + Math.sqrt((ded + iph) / maxN) * 13, 2.8, 16);
          return { lbl, ded, iph, l2, aes, sampleIdx: sampleIdx !== undefined ? sampleIdx : -1, x: xSk(l2), y: yAe(aes), r };
        });

        function paintAll() {
          const ctx = canvas.getContext('2d');
          ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, H);

          const xZero = xSk(0);
          ctx.beginPath(); ctx.setLineDash([4, 3]); ctx.moveTo(xZero, padT); ctx.lineTo(xZero, padT + ph);
          ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
          [0.25, 0.35, 0.45, 0.55, 0.65].forEach(v => {
            const y = yAe(v);
            ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y);
            ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 0.8; ctx.stroke();
            ctx.font = `500 10px ${T.mono}`; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(225,232,245,0.62)';
            ctx.fillText(v.toFixed(2), padL - 5, y + 3);
          });
          [[-6, '64× iPhone'], [-3, '8× iPhone'], [0, '1:1'], [3, '8× Ded'], [6, '64× Ded']].forEach(([lv, lbl]) => {
            ctx.font = `500 10px ${T.mono}`; ctx.textAlign = 'center';
            ctx.fillStyle = lv > 0 ? 'rgba(242,166,73,0.78)' : (lv < 0 ? 'rgba(88,152,248,0.78)' : 'rgba(225,232,245,0.65)');
            ctx.fillText(lbl, xSk(lv), padT + ph + 14);
          });

          pts.forEach(p => {
            const isSel = p.lbl === selTag;
            const col = p.l2 > 0.35 ? '#f3ad4a' : (p.l2 < -0.35 ? '#58a4ff' : '#44cbb8');
            ctx.beginPath(); ctx.arc(p.x, p.y, isSel ? p.r + 2 : p.r, 0, Math.PI * 2);
            ctx.fillStyle = rgba(col, isSel ? 0.95 : 0.46); ctx.fill();
            ctx.strokeStyle = isSel ? '#ffffff' : rgba(col, 0.85);
            ctx.lineWidth = isSel ? 2.2 : 0.9; ctx.stroke();
          });

          const keyShow = new Set(['Milky Way', 'Constellation', 'Mountain', 'Desert', 'Landscape', 'Selfie', 'Basketball', 'Document', 'Screenshot', 'Food', 'Sky', selTag]);
          const boxes = [];
          pts.filter(p => keyShow.has(p.lbl)).sort((a, b) => (b.lbl === selTag ? 1 : 0) - (a.lbl === selTag ? 1 : 0)).forEach(p => {
            const isSel = p.lbl === selTag;
            ctx.font = `${isSel ? '600 10px' : '500 9px'} ${T.sans}`;
            const tw = ctx.measureText(p.lbl).width;
            const ly = p.y - p.r - 5;
            const bx = [p.x - tw * 0.5 - 2, ly - 10, p.x + tw * 0.5 + 2, ly + 2];
            if (!isSel && boxes.some(b => bx[0] < b[2] && bx[2] > b[0] && bx[1] < b[3] && bx[3] > b[1])) return;
            boxes.push(bx);
            ctx.textAlign = 'center';
            ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(11,14,20,0.92)'; ctx.strokeText(p.lbl, p.x, ly);
            ctx.fillStyle = isSel ? '#ffffff' : 'rgba(235,240,248,0.88)'; ctx.fillText(p.lbl, p.x, ly);
          });
          ctx.font = `600 10px ${T.mono}`; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(230,236,248,0.86)';
          ctx.fillText(fitText(ctx, pw, `ALL ${allTags.length} ENRICHED VISION TAGS · CAMERA SKEW vs AESTHETIC · ${TOUCH ? 'TAP' : 'HOVER'} TO PREVIEW`, `${allTags.length} VISION TAGS · SKEW vs AESTHETIC`), padL, 14);
          ctx.restore();

          const cur = pts.find(p => p.lbl === selTag) || pts[0];
          const ratio = ((cur.ded + 1) / V.tot_ded_photos) / ((cur.iph + 1) / V.tot_iph_photos);
          const mag = Math.max(ratio, 1 / ratio);
          if (cur.sampleIdx >= 0 && BIN) {
            mini.show(BIN, D, cur.sampleIdx, cur.lbl, `${mag.toFixed(1)}× ${cur.l2 >= 0 ? 'Dedicated' : 'iPhone'} · ${fmtInt(cur.ded + cur.iph)} photos`, `Avg aesthetic ${cur.aes.toFixed(3)}`, cur.l2 >= 0 ? '#f3ad4a' : '#58a4ff');
          }
          ui.readout.innerHTML = `<span><strong>${esc(cur.lbl)}</strong> · ${fmtInt(cur.ded + cur.iph)} total (${fmtInt(cur.ded)} dedicated · ${fmtInt(cur.iph)} iPhone)</span><span><span class="${cur.l2 >= 0 ? 'amber' : 'blue'}">${mag.toFixed(1)}× ${cur.l2 >= 0 ? 'Dedicated' : 'iPhone'}</span> · avg aesthetic ${cur.aes.toFixed(3)}</span>`;
        }

        const pick = e => {
          const r = canvas.getBoundingClientRect();
          const mx = e.clientX - r.left, my = e.clientY - r.top;
          let best = null, bd = 20;
          pts.forEach(p => { const d = Math.hypot(mx - p.x, my - p.y); if (d < Math.max(p.r + 4, bd)) { bd = d; best = p.lbl; } });
          if (best && best !== selTag) { selTag = best; paintAll(); }
        };
        canvas.addEventListener('pointermove', pick);
        canvas.addEventListener('click', pick);

        redrawFn = paintAll;
        paintAll();
        wrap.append(canvas, mini.el);
        ui.stage.appendChild(wrap);

      } else {
        const C = V.census;
        const padT = 20, cols = 20, rows = 5;
        const cell = Math.min(22, Math.floor((w - 20) / cols) - 3);
        const gridW = cols * (cell + 3), x0 = Math.max(0, Math.round((w - gridW) * 0.5));
        const H = padT + rows * (cell + 3) + 22;
        const svg = el('svg', { class: 'ph-chart', viewBox: `0 0 ${w} ${H}`, role: 'img', 'aria-label': '100-cell proportional waffle showing 75.9 percent of photos contain zero faces' });

        svg.appendChild(el('text', { x: x0, y: 12, class: 'title' }, compact ? '1 Square = 1% · 76% Zero Faces vs 24% Portraits' : 'Every Square = 1% of Your 25,515 Photos · 76% Zero Faces vs. 24% Portraits & Groups'));
        const zeroPct = Math.round(C.face_buckets[0].pct);
        const onePct = Math.round(C.face_buckets[1].pct);
        for (let i = 0; i < 100; i++) {
          const r = Math.floor(i / cols), c = i % cols;
          const cls = i < zeroPct ? 'amber' : (i < zeroPct + onePct ? 'blue' : 'teal');
          svg.appendChild(el('rect', {
            x: x0 + c * (cell + 3), y: padT + r * (cell + 3),
            width: cell, height: cell, rx: 3, class: `bar ${cls}`, opacity: i < zeroPct ? '0.78' : '0.92',
          }));
        }
        svg.appendChild(el('text', { x: x0, y: H - 5, class: 'small mono' },
          compact
            ? `0 faces (${C.face_buckets[0].pct}%) · 1 face (${C.face_buckets[1].pct}%) · 2+ (${(100 - C.face_buckets[0].pct - C.face_buckets[1].pct).toFixed(1)}%)`
            : `Amber: 0 faces (${C.face_buckets[0].pct}%) · Cobalt: 1 face (${C.face_buckets[1].pct}%) · Teal: 2+ faces (${(100 - C.face_buckets[0].pct - C.face_buckets[1].pct).toFixed(1)}%)`));
        ui.stage.appendChild(svg);

        const chips = h('div', 'ph-chips');
        [
          ['blue', 'Human Faces', fmtInt(C.human_faces), `${C.smile_pct}% smiling · ${C.blink_pct}% blinking`],
          ['amber', 'Eyewear & Pets', `${C.eyeglasses_pct}% / ${C.sunglasses_pct}%`, `glasses / shades · ${C.dog_faces} dogs · ${C.cat_faces} cats`],
          ['teal', 'Live Text (OCR)', fmtInt(C.ocr_count), `${C.ocr_pct}% of library silently OCR’d`],
          ['red', 'Liftable Stickers', fmtInt(C.sticker_count), `${C.sticker_pct}% scored sticker-ready (>0.5)`],
        ].forEach(([cls, k, v, s]) => {
          const c = h('div', `ph-chip ${cls}`);
          c.append(h('span', 'k', k), h('span', 'v', v), h('span', 's', s));
          chips.appendChild(c);
        });
        ui.extra.appendChild(chips);
        ui.readout.innerHTML = `<span><strong>${C.face_buckets[0].pct}% of all photos have zero faces</strong> (${fmtInt(C.face_buckets[0].count)} landscapes, cities & objects)</span><span>${fmtInt(C.memories)} Memories · ${fmtInt(C.highlights)} Highlights · ${fmtInt(C.moments)} Moments</span>`;
      }
    }

    observeWidth(ui.stage, draw);
    draw();

    return {
      act(cmd) {
        if (cmd === 'view-census') setView('census');
        else if (cmd === 'view-all-tags') setView('all');
        else if (cmd === 'tag-milkyway') { selTag = 'Milky Way'; setView('constellation'); }
        else if (cmd === 'tag-basketball') { selTag = 'Basketball'; setView('constellation'); }
        else if (cmd === 'tag-selfie') { selTag = 'Selfie'; setView('constellation'); }
      },
    };
  }

  /* =========================================================================
     FIGURE 8: Compact Aesthetic Ridgelines + Camera Photo Strip + Obsidian
               CLIP Scatter + Obsidian Neon 3D Iconic = -1 Cliff
     ========================================================================= */
  function buildAI(fig, D, BIN) {
    const AI = D.ai;
    const E = D.embedding;
    let view = 'ridge'; // 'ridge' | 'crossing' | 'manifold'
    let selGear = 1; // Sony Mirrorless
    let selDec = 8;
    let orbit = null, focusFavs = ''; // 'fav' or 'top' while one of the two small groups is picked out
    let hover3dIdx = -1;

    const ui = makeShell(fig, [], []);
    ui.legend.innerHTML = '';
    const seg = makeSegmented([
      ['ridge', 'Ridgelines & Radar'],
      ['crossing', 'Curves & CLIP r=0.64'],
      ['manifold', '3D Iconic = −1 Cliff'],
    ], 'ridge', setView, 'Apple AI view');
    ui.legend.appendChild(seg.el);
    ui.actions.innerHTML = '';
    ui.actions.appendChild(makeInlineDots([
      ['amber', 'Dedicated'],
      ['blue', 'iPhone (GPS)'],
      ['teal', 'Shared / Top 3'],
      ['red', 'Screenshots / Edited'],
    ]));

    let thumbRefreshFn = null;
    onThumbReady(() => { if (thumbRefreshFn) thumbRefreshFn(); });

    function setView(v) {
      view = v;
      seg.set(v);
      draw();
    }

    function draw() {
      const w = stageW(ui.stage);
      const T = readTheme(fig);
      ui.stage.innerHTML = '';
      orbit = null;
      thumbRefreshFn = null;

      if (view === 'ridge') {
        const stacked = w < 620;
        const leftW = stacked ? w : Math.round(w * 0.56);
        const rightX = stacked ? 0 : leftW + 16;
        const rightW = stacked ? w : (w - rightX);
        const gRows = AI.gear_profiles;
        const stepY = 23, peakH = 33, topY = 28;
        const leftH = topY + gRows.length * stepY + 20;
        const rightTop = stacked ? leftH + 10 : 0;
        const rightH = 234;
        const H = stacked ? (rightTop + rightH + 8) : Math.max(leftH, rightH + 6);

        const svg = el('svg', { class: 'ph-chart', viewBox: `0 0 ${w} ${H}`, role: 'img', 'aria-label': 'Overlapping Apple Aesthetic ridgeline density distributions and 7-axis camera sub-model radar' });

        const lblW = stacked ? 112 : 116, padR = 14, pw = leftW - lblW - padR;
        svg.appendChild(el('text', { x: 0, y: 12, class: 'title' }, 'Aesthetic Probability Density (Joyplot)'));
        const xHalf = lblW + 0.5 * pw;
        svg.appendChild(el('line', { x1: xHalf, x2: xHalf, y1: topY - 10, y2: topY + (gRows.length - 1) * stepY + 4, class: 'bench' }));

        gRows.forEach((g, i) => {
          const baseY = topY + i * stepY + 11;
          const isSel = i === selGear;
          const isDed = /Sony|Canon|Nikon|DJI/.test(g.name);
          const col = g.name === 'Screenshot' ? T.red : (isDed ? T.amber : (g.name.includes('iPhone') ? T.blue : T.slate));
          const ridge = g.ridge || [];
          if (ridge.length) {
            let d = `M${lblW},${baseY}`;
            ridge.forEach((v, bi) => {
              const rx = lblW + ((bi + 0.5) / ridge.length) * pw;
              const ry = baseY - v * peakH;
              d += ` L${rx.toFixed(1)},${ry.toFixed(1)}`;
            });
            d += ` L${lblW + pw},${baseY} Z`;
            svg.appendChild(el('path', {
              d, fill: rgba(col, isSel ? 0.44 : 0.18), stroke: col,
              'stroke-width': isSel ? '2.1' : '1.1',
            }));
          }
          svg.appendChild(el('circle', { cx: lblW + g.aes * pw, cy: baseY, r: isSel ? 3.4 : 2.2, fill: col }));
          const nm = g.name.replace('DJI / Hasselblad Drone', 'DJI / Hasselblad').replace('iPhone 12 Pro Max/12', 'iPhone 12 Pro/12');
          svg.appendChild(el('text', { x: 0, y: baseY + 3, class: isSel ? 'strong' : '' }, nm));

          const hit = el('rect', { x: 0, y: baseY - stepY * 0.7, width: leftW, height: stepY, class: 'hit' });
          hit.addEventListener('pointerenter', () => { if (selGear !== i) { selGear = i; draw(); } });
          hit.addEventListener('click', () => { selGear = i; draw(); });
          svg.appendChild(hit);
        });
        [0, 0.25, 0.5, 0.75, 1.0].forEach(v => {
          svg.appendChild(el('text', { x: lblW + v * pw, y: topY + gRows.length * stepY + 4, 'text-anchor': v === 1 ? 'end' : (v === 0 ? 'start' : 'middle'), class: 'small mono' }, v.toFixed(2)));
        });

        const cx = rightX + rightW * 0.5, cy = rightTop + 128, rad = Math.min(rightW * 0.33, 80);
        const curG = gRows[selGear] || gRows[1];
        const refG = gRows.find(x => x.name === 'iPhone 15 Pro Max') || gRows[5];
        svg.appendChild(el('text', { x: cx, y: rightTop + 12, 'text-anchor': 'middle', class: 'title' }, `7-Axis Vision Radar · ${curG.name.split(' /')[0]}`));

        const axes = [
          ['Aesthetic', g => g.aes],
          ['Comp', g => clamp((g.comp + 0.25) / 0.68, 0, 1)],
          ['Lighting', g => clamp((g.light + 0.14) / 0.32, 0, 1)],
          ['Color', g => clamp(g.color / 0.15, 0, 1)],
          ['Bokeh', g => clamp((g.bokeh + 0.05) / 0.15, 0, 1)],
          ['Sharp', g => clamp(g.sharp / 0.09, 0, 1)],
          ['Wallp', g => clamp(g.wallp / 0.65, 0, 1)],
        ];
        [0.33, 0.66, 1.0].forEach(f => {
          svg.appendChild(el('circle', { cx, cy, r: rad * f, fill: 'none', class: f === 1 ? 'axis' : 'grid' }));
        });
        axes.forEach(([lbl], ai) => {
          const ang = -Math.PI / 2 + (ai / axes.length) * Math.PI * 2;
          svg.appendChild(el('line', { x1: cx, y1: cy, x2: cx + Math.cos(ang) * rad, y2: cy + Math.sin(ang) * rad, class: 'grid' }));
          const lx = cx + Math.cos(ang) * (rad + 15), ly = cy + Math.sin(ang) * (rad + 13) + 3;
          svg.appendChild(el('text', { x: lx, y: ly, 'text-anchor': 'middle', class: 'small mono' }, lbl));
        });

        const polyFor = g => axes.map(([, fn], ai) => {
          const ang = -Math.PI / 2 + (ai / axes.length) * Math.PI * 2;
          const r = rad * clamp(fn(g), 0.06, 1.0);
          return `${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`;
        }).join(' ');

        svg.appendChild(el('polygon', { points: polyFor(refG), fill: rgba(T.blue, 0.10), stroke: T.blue, 'stroke-width': '1.3', 'stroke-dasharray': '3.5 2.5' }));
        const isDed = /Sony|Canon|Nikon|DJI/.test(curG.name);
        const aCol = curG.name === 'Screenshot' ? T.red : (isDed ? T.amber : T.blue);
        svg.appendChild(el('polygon', { points: polyFor(curG), fill: rgba(aCol, 0.28), stroke: aCol, 'stroke-width': '2.1' }));

        // Live 4-photo Real Camera Specimen Strip directly below Ridgeline + Radar!
        const strip = h('div', 'ph-filmstrip');
        const sLbl = h('span', 'fs-lbl', `Top ${curG.name.split(' /')[0]} frames ·`);
        const sThumbs = h('div', 'fs-thumbs');
        const sCvs = Array.from({ length: 4 }, () => {
          const c = document.createElement('canvas'); c.width = 76; c.height = 76; c.setAttribute('aria-hidden', 'true');
          sThumbs.appendChild(c); return c;
        });
        const sMeta = h('span', 'fs-meta', `Aes ${curG.aes.toFixed(3)} · ${curG.share_pct}% shared · ${curG.edit_pct}% edited`);
        strip.append(sLbl, sThumbs, sMeta);

        const paintCamStrip = () => {
          const samps = curG.samples || [];
          sCvs.forEach((cv, k) => {
            const c2 = cv.getContext('2d');
            c2.clearRect(0, 0, 76, 76);
            if (samps[k] !== undefined && window.__phThumb) window.__phThumb.draw(c2, samps[k], 76);
            else { c2.fillStyle = '#202633'; c2.fillRect(0, 0, 76, 76); }
          });
        };
        thumbRefreshFn = paintCamStrip;
        paintCamStrip();

        ui.stage.append(svg, strip);
        ui.readout.innerHTML = `<span><strong>${esc(curG.name)}</strong> (n=${fmtInt(curG.n)}) · Aesthetic <strong>${curG.aes.toFixed(3)}</strong> · Comp ${curG.comp >= 0 ? '+' : ''}${curG.comp.toFixed(3)} · Light ${curG.light >= 0 ? '+' : ''}${curG.light.toFixed(3)} · Bokeh ${curG.bokeh >= 0 ? '+' : ''}${curG.bokeh.toFixed(3)}</span><span>Dashed radar baseline: <span class="blue">iPhone 15 Pro Max (${AI.gear_profiles.find(g => g.name === 'iPhone 15 Pro Max').aes.toFixed(3)})</span></span>`;

      } else if (view === 'crossing') {
        const split = h('div', 'ph-split-2');
        const lBox = h('div'), rWrap = h('div', 'ph-obs-wrap');
        rWrap.style.cursor = 'crosshair';
        split.append(lBox, rWrap);
        ui.stage.appendChild(split);

        const lw = stageW(lBox), rw = stageW(rWrap);
        const panelH = 236, topY = 24, botY = 26, ph = panelH - topY - botY;

        // Left SVG: Crossing Share vs Edit Curves
        const svg = el('svg', { class: 'ph-chart', viewBox: `0 0 ${lw} ${panelH}`, role: 'img', 'aria-label': 'Human share and edit curves across Apple Aesthetic deciles' });
        const padL = 34, padR = 30, pw = lw - padL - padR;
        svg.appendChild(el('text', { x: 0, y: 12, class: 'title' }, 'Share Rate (↑3×) vs. Edit Rate (↓7×)'));
        const decs = AI.deciles.slice(0, 9);
        const step = pw / decs.length;
        const ySh = v => topY + ph - (v / 42) * ph;
        const yEd = v => topY + ph - (v / 8.5) * ph;

        [0, 10, 20, 30, 40].forEach(v => {
          const y = ySh(v);
          svg.appendChild(el('line', { x1: padL, x2: padL + pw, y1: y, y2: y, class: v === 0 ? 'axis' : 'grid' }));
          svg.appendChild(el('text', { x: padL - 5, y: y + 3.5, 'text-anchor': 'end', class: 'teal mono', style: 'font-size:10px;' }, `${v}%`));
        });
        [0, 2, 4, 6, 8].forEach(v => {
          svg.appendChild(el('text', { x: padL + pw + 5, y: yEd(v) + 3.5, class: 'red mono', style: 'font-size:10px;' }, `${v}%`));
        });

        const shPts = [], edPts = [];
        decs.forEach((d, i) => {
          const cx = padL + (i + 0.5) * step;
          svg.appendChild(el('rect', { x: cx - step * 0.34, y: topY + ph - (d.ded_pct / 100) * ph, width: step * 0.68, height: (d.ded_pct / 100) * ph, rx: 2, class: 'bar amber', opacity: i === selDec ? '0.30' : '0.13' }));
          shPts.push([cx, ySh(d.shared_pct)]); edPts.push([cx, yEd(d.edited_pct)]);
          svg.appendChild(el('text', { x: cx, y: topY + ph + 14, 'text-anchor': 'middle', class: i === selDec ? 'mono strong' : 'small mono' }, d.lo.toFixed(1)));
          const hit = el('rect', { x: padL + i * step, y: topY, width: step, height: ph + 18, class: 'hit' });
          hit.addEventListener('pointerenter', () => { if (selDec !== i) { selDec = i; draw(); } });
          svg.appendChild(hit);
        });
        svg.appendChild(el('path', { d: shPts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '), class: 'line teal' }));
        svg.appendChild(el('path', { d: edPts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '), class: 'line red' }));
        shPts.forEach(([cx, y], i) => svg.appendChild(el('circle', { cx, cy: y, r: i === selDec ? 4.6 : 2.8, fill: i === selDec ? 'var(--bg)' : T.teal, stroke: T.teal, 'stroke-width': '1.8' })));
        edPts.forEach(([cx, y], i) => svg.appendChild(el('circle', { cx, cy: y, r: i === selDec ? 4.6 : 2.8, fill: i === selDec ? 'var(--bg)' : T.red, stroke: T.red, 'stroke-width': '1.8' })));
        svg.appendChild(el('text', { x: padL + pw, y: ySh(36.8) - 8, 'text-anchor': 'end', class: 'teal mono halo', style: 'font-size:10px;' }, 'Shared 36.8%'));
        svg.appendChild(el('text', { x: padL + 0.4 * step, y: yEd(7.3) - 7, 'text-anchor': 'start', class: 'red mono halo', style: 'font-size:10px;' }, 'Edited 7.3%'));
        lBox.appendChild(svg);

        // Right Obsidian Canvas: ALL 25,515 Photos Open CLIP vs Apple AI + Live Photo Hover Card!
        const rPadL = 34, rPadR = 10, rPw = rw - rPadL - rPadR;
        const canvas = document.createElement('canvas');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(rw * dpr); canvas.height = Math.round(panelH * dpr);
        canvas.style.cssText = `display:block;width:${rw}px;height:${panelH}px;`;
        const mini = createMiniCard('left');
        labelCanvas(canvas, `All ${fmtInt(BIN.n)} photos, CLIP aesthetic score against Apple's, Pearson r ${E.clip_vs_apple_r.toFixed(2)}`);
        let scHover = -1;

        const yAp = v => topY + ph - clamp(v, 0, 1) * ph;
        const [cLo, cHi] = E.clip_aes_range || [-0.12, 0.14];
        const xCl = v => rPadL + clamp((v - cLo) / Math.max(1e-4, cHi - cLo), 0, 1) * rPw;

        function paintScatter() {
          const ctx = canvas.getContext('2d');
          ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, rw, panelH);

          ctx.font = `600 10px ${T.mono}`; ctx.fillStyle = 'rgba(232, 240, 252, 0.88)'; ctx.textAlign = 'left';
          ctx.fillText(fitText(ctx, rw - 20, `ALL ${fmtInt(BIN.n)} PHOTOS · CLIP vs APPLE AI (r = ${E.clip_vs_apple_r.toFixed(2)})`, `CLIP vs APPLE AI (r = ${E.clip_vs_apple_r.toFixed(2)})`), 10, 15);

          [0, 0.25, 0.5, 0.75, 1.0].forEach(v => {
            const y = yAp(v);
            ctx.beginPath(); ctx.moveTo(rPadL, y); ctx.lineTo(rPadL + rPw, y);
            ctx.strokeStyle = v === 0 ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.06)';
            ctx.lineWidth = 0.8; ctx.stroke();
            ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = 'rgba(196, 212, 238, 0.62)'; ctx.textAlign = 'right';
            ctx.fillText(v.toFixed(2), rPadL - 5, y + 3);
          });

          if (BIN) {
            for (let i = 0; i < BIN.n; i++) {
              const px = rPadL + (BIN.clipAes[i] / 255) * rPw;
              const py = yAp(BIN.aes[i] / 255);
              const g = BIN.gear[i];
              ctx.fillStyle = g === 4 ? 'rgba(248, 96, 90, 0.30)' : ((g === 1 || g === 2 || g === 3) ? 'rgba(246, 178, 72, 0.28)' : 'rgba(88, 162, 252, 0.20)');
              ctx.fillRect(px - 0.65, py - 0.65, 1.35, 1.35);
            }
          }

          const cBins = E.clip_vs_apple_bins || [];
          if (cBins.length) {
            ctx.beginPath();
            cBins.forEach((b, i) => { const x = xCl(b.clip), y = yAp(b.p75); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
            for (let i = cBins.length - 1; i >= 0; i--) ctx.lineTo(xCl(cBins[i].clip), yAp(cBins[i].p25));
            ctx.closePath(); ctx.fillStyle = 'rgba(72, 232, 206, 0.14)'; ctx.fill();

            ctx.beginPath();
            cBins.forEach((b, i) => { const x = xCl(b.clip), y = yAp(b.apple); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.0; ctx.stroke();
            cBins.forEach(b => {
              ctx.beginPath(); ctx.arc(xCl(b.clip), yAp(b.apple), 2.4, 0, Math.PI * 2);
              ctx.fillStyle = '#0d1320'; ctx.fill(); ctx.strokeStyle = '#48e8ce'; ctx.lineWidth = 1.4; ctx.stroke();
            });
          }

          if (scHover >= 0) {
            const hx = rPadL + (BIN.clipAes[scHover] / 255) * rPw, hy = yAp(BIN.aes[scHover] / 255);
            ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2);
            ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2; ctx.stroke();
          }

          ctx.font = `500 10px ${T.mono}`; ctx.fillStyle = 'rgba(196, 212, 238, 0.62)';
          ctx.textAlign = 'center';
          ctx.fillText(fitText(ctx, rPw, 'CLIP score: ← screenshot · dramatic landscape →', 'CLIP: ← screenshot · landscape →'), rPadL + rPw / 2, topY + ph + 14);
          ctx.restore();
        }

        const pickSc = e => {
          const r = canvas.getBoundingClientRect();
          const mx = e.clientX - r.left, my = e.clientY - r.top;
          if (mx < rPadL || mx > rPadL + rPw || my < topY || my > topY + ph) return;
          let best = -1, bd = 20;
          for (let i = 0; i < BIN.n; i += 3) {
            const d = Math.hypot(mx - (rPadL + (BIN.clipAes[i] / 255) * rPw), my - yAp(BIN.aes[i] / 255));
            if (d < bd) { bd = d; best = i; }
          }
          if (best >= 0 && best !== scHover) {
            scHover = best;
            const apV = (BIN.aes[best] / 255).toFixed(2);
            const clV = (cLo + (BIN.clipAes[best] / 255) * (cHi - cLo)).toFixed(3);
            const mo = MONTHS[clamp(Math.floor(BIN.doy[best] / 30.5), 0, 11)];
            mini.show(BIN, D, best, `Apple ${apV} · CLIP ${Number(clV) >= 0 ? '+' : ''}${clV}`, `${mo} ${BIN.year[best]} · ${GEAR_NAMES[BIN.gear[best]]}`, fmtExifExposure(BIN, best) || 'Open CLIP vs Apple AI');
            paintScatter();
          }
        };
        canvas.addEventListener('pointermove', pickSc);
        canvas.addEventListener('click', pickSc);
        rWrap.addEventListener('pointerleave', () => { scHover = -1; mini.hide(); paintScatter(); });

        paintScatter();
        rWrap.append(canvas, mini.el);

        const d = AI.deciles[selDec] || AI.deciles[8];
        ui.readout.innerHTML = `<span>Decile [${d.bin}): <span class="teal">${d.shared_pct}% shared</span> · <span class="red">${d.edited_pct}% edited</span> · <span class="amber">${d.ded_pct}% dedicated</span></span><span>All <strong>${fmtInt(BIN.n)} photos</strong> plotted · CLIP tracks Apple AI at <strong>r = ${E.clip_vs_apple_r.toFixed(3)}</strong> (ρ = ${E.clip_vs_apple_rho.toFixed(3)})</span>`;

      } else {
        // Dark Obsidian Neon 3D Aesthetic × Curation × Iconic = -1 Cliff (ALL 25,515 Photos + Real-Photo Inspection!)
        const obsHost = h('div', 'ph-obs-wrap');
        obsHost.style.background = 'radial-gradient(ellipse at 50% 42%, #131c31 0%, #070a13 84%)';
        const mini = createMiniCard('');
        const specialPts = []; // cached screen coords of Favorites + Top 3 for instant hover picking!

        const show3dCard = (idx, roleLbl, dotCol) => {
          if (idx < 0 || idx >= BIN.n) return;
          const mo = MONTHS[clamp(Math.floor(BIN.doy[idx] / 30.5), 0, 11)];
          const icoStr = BIN.ico[idx] > 0 ? ((BIN.ico[idx] - 1) / 254).toFixed(2) : '−1 (unscored)';
          mini.show(BIN, D, idx, `${roleLbl} · Aes ${(BIN.aes[idx] / 255).toFixed(2)}`, `${mo} ${BIN.year[idx]} · ${GEAR_NAMES[BIN.gear[idx]]}`, `Cur ${(BIN.cur[idx] / 255).toFixed(2)} · Iconic ${icoStr}`, dotCol);
        };

        orbit = createOrbitStage(fig, obsHost, {
          label: 'Draggable obsidian 3D manifold of all 25,515 photos across Apple Aesthetic, Curation, and Iconic scores showing all 7,404 GPS-less dedicated-camera frames collapsed onto Iconic = -1',
          yaw: -0.58, pitch: 0.28, zoom: 1.0, scaleFactor: 0.37, cyFrac: 0.53, aspect: 0.43, minH: 278, maxH: 332,
          onHover(mx, my) {
            let best = null, bd = 20;
            for (let k = 0; k < specialPts.length; k++) {
              const sp = specialPts[k];
              const d = Math.hypot(mx - sp.sx, my - sp.sy);
              if (d < bd) { bd = d; best = sp; }
            }
            if (best) {
              if (hover3dIdx !== best.idx) {
                hover3dIdx = best.idx;
                show3dCard(best.idx, best.isFav ? 'Favorite' : 'Top ≥0.90 Masterpiece', best.isFav ? '#60a5fa' : '#48e8ce');
                return true;
              }
            } else if (hover3dIdx >= 0) {
              hover3dIdx = -1;
              mini.hide();
              return true;
            }
            return false;
          },
          draw(ctx, W, H, proj, Th) {
            const box = (x, y, z) => proj((x - 0.5) * 1.9, (y - 0.5) * 1.6, z * 0.95);
            // Glowing crimson ICONIC = -1 laser wall
            const fl = [box(0, 0, -1), box(1, 0, -1), box(1, 1, -1), box(0, 1, -1)];
            ctx.beginPath(); ctx.moveTo(fl[0].sx, fl[0].sy);
            fl.slice(1).forEach(p => ctx.lineTo(p.sx, p.sy)); ctx.closePath();
            ctx.fillStyle = 'rgba(242, 72, 82, 0.12)'; ctx.fill();
            ctx.strokeStyle = 'rgba(248, 98, 102, 0.72)'; ctx.lineWidth = 1.4; ctx.stroke();

            // Delicate glass cube wireframe
            const edges = [
              [[0,0,-1],[0,0,0.8]], [[1,0,-1],[1,0,0.8]], [[1,1,-1],[1,1,0.8]], [[0,1,-1],[0,1,0.8]],
              [[0,0,0],[1,0,0]], [[1,0,0],[1,1,0]], [[1,1,0],[0,1,0]], [[0,1,0],[0,0,0]],
            ];
            ctx.strokeStyle = 'rgba(154, 186, 236, 0.20)'; ctx.lineWidth = 0.85;
            edges.forEach(([a, b]) => { const p0 = box(...a), p1 = box(...b); ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy); ctx.lineTo(p1.sx, p1.sy); ctx.stroke(); });

            const f0 = box(0, 0.75, 0.4), f1 = box(1, 0.75, 0.4);
            ctx.beginPath(); ctx.setLineDash([4, 3]); ctx.moveTo(f0.sx, f0.sy); ctx.lineTo(f1.sx, f1.sy);
            ctx.strokeStyle = 'rgba(96, 178, 255, 0.65)'; ctx.lineWidth = 1.1; ctx.stroke(); ctx.setLineDash([]);

            const lblAt = (pt, txt, col) => {
              const p = box(...pt);
              ctx.font = `600 10px ${Th.mono}`; ctx.textAlign = 'center';
              const half = ctx.measureText(txt).width / 2 + 4, x = clamp(p.sx, half, W - half);
              ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(7, 10, 19, 0.94)'; ctx.strokeText(txt, x, p.sy);
              ctx.fillStyle = col; ctx.fillText(txt, x, p.sy);
            };
            lblAt([W < 480 ? 0.26 : 0.46, -0.14, -1], W < 480 ? 'AESTHETIC' : 'AESTHETIC (0 → 1)', 'rgba(220, 232, 250, 0.82)');
            lblAt([-0.20, 0.44, -1], 'CURATION', 'rgba(220, 232, 250, 0.82)');
            lblAt([1.16, 0.14, -1], 'ICONIC = −1 WALL', '#f87171');
            lblAt([0.96, 0.22, 0.56], 'ICONIC > 0 (GPS)', '#60a5fa');

            const aDim = focusFavs ? 0.10 : 0.34;
            const cAmb = `rgba(248, 178, 72, ${focusFavs ? 0.14 : 0.46})`;
            const cBlu = `rgba(88, 168, 255, ${aDim})`;
            const cRed = `rgba(248, 96, 92, ${focusFavs ? 0.10 : 0.34})`;
            const cSla = `rgba(148, 166, 198, ${focusFavs ? 0.08 : 0.22})`;
            specialPts.length = 0;

            for (let pass = 0; pass < 2; pass++) {
              for (let i = 0; i < BIN.n; i++) {
                const hasIco = BIN.ico[i] > 0;
                if ((pass === 0 && hasIco) || (pass === 1 && !hasIco)) continue;
                const av = BIN.aes[i] / 255;
                const cv = BIN.cur[i] / 255;
                const iv = hasIco ? clamp(((BIN.ico[i] - 1) / 254), 0, 0.8) : -1.0;
                const isFav = (BIN.exFlags[i] & 1) === 1;
                const isTop3 = av >= 0.898;
                if (isFav || isTop3) {
                  const q = box(av, cv, iv);
                  specialPts.push({ idx: i, av, cv, iv, isFav, isTop3, sx: q.sx, sy: q.sy });
                  continue;
                }
                const q = box(av, cv, iv);
                const g = BIN.gear[i];
                ctx.fillStyle = (g === 1 || g === 2 || g === 3) ? cAmb : (g === 0 ? cBlu : (g === 4 ? cRed : cSla));
                ctx.fillRect(q.sx - 0.8, q.sy - 0.8, 1.7, 1.7);
              }
            }

            specialPts.forEach(sp => {
              const isHov = sp.idx === hover3dIdx, picked = isHov || focusFavs === (sp.isFav ? 'fav' : 'top');
              if (sp.iv > 0) {
                const base = box(sp.av, sp.cv, -1);
                ctx.beginPath(); ctx.moveTo(base.sx, base.sy); ctx.lineTo(sp.sx, sp.sy);
                ctx.strokeStyle = 'rgba(96, 182, 255, 0.62)'; ctx.lineWidth = 1.25; ctx.stroke();
              }
              const rad = picked ? 7.2 : 5.6;
              ctx.beginPath();
              if (sp.isFav) {
                ctx.moveTo(sp.sx, sp.sy - rad); ctx.lineTo(sp.sx + rad, sp.sy);
                ctx.lineTo(sp.sx, sp.sy + rad); ctx.lineTo(sp.sx - rad, sp.sy); ctx.closePath();
                ctx.fillStyle = '#60a5fa';
              } else {
                ctx.arc(sp.sx, sp.sy, rad, 0, Math.PI * 2);
                ctx.fillStyle = '#48e8ce';
              }
              ctx.fill(); ctx.strokeStyle = picked ? '#fde68a' : '#ffffff'; ctx.lineWidth = picked ? 2.4 : 1.4; ctx.stroke();
            });

            const favP = box(0.39, 0.75, 0.40);
            ctx.font = `600 10px ${Th.sans}`; ctx.textAlign = 'left';
            ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(7, 10, 19, 0.94)';
            const favTxt = fitText(ctx, W < 480 ? 90 : W - favP.sx - 14, '4 Favorites (Curation forced to 0.75)', '4 Favorites (0.75)', '4 Favorites');
            ctx.strokeText(favTxt, favP.sx + 9, favP.sy - 4);
            ctx.fillStyle = '#93c5fd'; ctx.fillText(favTxt, favP.sx + 9, favP.sy - 4);

            const topP = box(0.92, 0.88, -1.0);
            ctx.textAlign = 'right';
            const topTxt = fitText(ctx, W < 480 ? 90 : topP.sx - 14, 'Top 3 (≥0.90, 100% shared · Iconic = −1)', 'Top 3 (≥0.90)');
            ctx.strokeText(topTxt, topP.sx - 9, topP.sy - 6);
            ctx.fillStyle = '#5eead4'; ctx.fillText(topTxt, topP.sx - 9, topP.sy - 6);

            ctx.font = `500 10px ${Th.mono}`; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(206, 222, 248, 0.72)';
            ctx.fillText(TOUCH ? fitText(ctx, W - 24, 'DRAG TO TURN · PINCH TO ZOOM · TAP A DIAMOND OR GEM', 'DRAG · PINCH · TAP A DIAMOND OR GEM') : fitText(ctx, W - 24, 'DRAG TO ORBIT · HOVER BLUE DIAMONDS OR TEAL GEMS TO SEE THUMBNAILS', 'DRAG TO ORBIT · HOVER DIAMONDS OR GEMS'), 12, 17);
          },
        });
        obsHost.querySelector('.ph-canvas-wrap').style.background = 'none';
        const orbHint = obsHost.querySelector('.ph-canvas-hint');
        if (orbHint) orbHint.hidden = true;
        obsHost.appendChild(mini.el);
        ui.stage.appendChild(obsHost);

        // If focused via Top 3 or Favorites action link, immediately display the hero real photo card!
        const group = focusFavs === 'fav' ? AI.favorites : focusFavs === 'top' ? AI.top3 : [];
        if (group.length && group[0].idx >= 0) {
          hover3dIdx = group[0].idx;
          show3dCard(hover3dIdx, focusFavs === 'fav' ? 'Favorite' : 'Top ≥0.90 Masterpiece', focusFavs === 'fav' ? '#60a5fa' : '#48e8ce');
        }
        ui.readout.innerHTML = `<span><strong>All ${fmtInt(BIN.n)} photos plotted in 3D:</strong> <span class="amber">0 of 7,404 GPS-less dedicated-camera frames</span> leave the Iconic = −1 wall</span><span><span class="red">${AI.engagement.never_viewed_pct}%</span> (${fmtInt(AI.engagement.never_viewed)}) never opened once</span>`;
      }
    }

    observeWidth(ui.stage, draw);
    draw();

    return {
      act(cmd) {
        if (cmd === 'ai-sony') { selGear = 1; setView('ridge'); }
        else if (cmd === 'ai-crossing') setView('crossing');
        else if (cmd === 'ai-cliff') { focusFavs = ''; hover3dIdx = -1; setView('manifold'); if (orbit) orbit.flyTo(-0.56, 0.26, 1.0); }
        else if (cmd === 'ai-favorites') { focusFavs = 'fav'; setView('manifold'); if (orbit) orbit.flyTo(-0.78, 0.24, 1.04); }
        else if (cmd === 'ai-top3') { focusFavs = 'top'; setView('manifold'); if (orbit) orbit.flyTo(-0.46, 0.34, 1.04); }
      },
    };
  }

  /* =========================================================================
     EXPANDABLE FULL BREAKDOWN & TECHNICAL APPENDIX
     ========================================================================= */
  function buildAppendix(host, D, apis) {
    if (!host || !D.appendix) return;
    const APP = D.appendix;
    const E = D.embedding;
    const A = D.atlas;
    const fmtLag = s => {
      if (s === null || s === undefined) return '—';
      if (s < 60) return `${s.toFixed(1)}s`;
      if (s < 3600) return `${(s / 60).toFixed(0)}m`;
      if (s < 86400) return `${(s / 3600).toFixed(1)}h`;
      return `${(s / 86400).toFixed(1)}d`;
    };
    const jumpTo = (figId, cmd) => {
      const api = apis[figId];
      const target = document.getElementById(figId);
      if (target) target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      if (api) api.act(cmd);
    };

    host.innerHTML = '';
    host.appendChild(h('p', 'ph-appendix-intro',
      'Expand any section below for complete reference tables built directly from Photos.sqlite and CLIP ViT-B/32. Select any destination or visual continent to jump directly to it in the figures above.'));

    function makePanel(title, statText, buildBody, openDefault = false) {
      const det = h('details', 'ph-app-panel');
      if (openDefault) det.open = true;
      const sum = h('summary');
      sum.append(h('span', 'app-title', title), h('span', 'app-stat', statText));
      const body = h('div', 'ph-app-body');
      buildBody(body);
      det.append(sum, body);
      host.appendChild(det);
    }

    // 1. All Travel Destinations & Extracted Palettes
    makePanel('All geotagged travel hubs & extracted trip palettes', `${A.hubs.length} hubs · ${fmtInt(A.stats.gps_count)} GPS assets`, body => {
      const bar = h('div', 'ph-app-bar');
      const inp = h('input', 'ph-app-search');
      inp.type = 'search'; inp.placeholder = 'Filter destinations or countries…';
      inp.setAttribute('aria-label', 'Filter travel destinations');
      const cntLbl = h('span', 'mono', `${A.hubs.length} destinations`);
      cntLbl.style.cssText = 'font-size:0.71rem;color:var(--fg-3);';
      bar.append(inp, cntLbl);
      const wrap = h('div', 'ph-tbl-wrap');
      const tbl = h('table', 'ph-tbl');
      tbl.innerHTML = '<thead><tr><th>Destination</th><th>Country</th><th class="num">Assets</th><th>Span</th><th class="num">Lat / Lon</th><th class="num">Aes</th><th>Palette</th></tr></thead><tbody></tbody>';
      const tbody = tbl.querySelector('tbody');

      const renderRows = q => {
        const ql = (q || '').trim().toLowerCase();
        const rows = ql ? A.hubs.filter(hb => [hb.name, hb.country, zhT(hb.name), zhT(hb.country)].some(t => t.toLowerCase().includes(ql))) : A.hubs;
        cntLbl.textContent = `${rows.length} of ${A.hubs.length} destinations`;
        tbody.innerHTML = '';
        rows.forEach(hb => {
          const tr = h('tr');
          const span = hb.first_ym === hb.last_ym ? fmtYM(hb.first_ym) : `${fmtYM(hb.first_ym)}–${fmtYM(hb.last_ym)}`;
          const tdName = h('td');
          const btn = h('button', 'app-fly', hb.name);
          btn.type = 'button';
          btn.addEventListener('click', () => jumpTo('ph-atlas', `fly-hub:${hb.name}`));
          tdName.appendChild(btn);
          tr.appendChild(tdName);
          tr.insertAdjacentHTML('beforeend',
            `<td>${esc(hb.country)}</td>` +
            `<td class="num strong">${fmtInt(hb.count)}</td>` +
            `<td class="mono">${esc(span)}</td>` +
            `<td class="num">${hb.lat.toFixed(1)}°, ${hb.lon.toFixed(1)}°</td>` +
            `<td class="num">${hb.avg_aes ? hb.avg_aes.toFixed(2) : '—'}</td>` +
            `<td>${swatchesHtml(hb.pal)}</td>`);
          tbody.appendChild(tr);
        });
      };
      inp.addEventListener('input', () => renderRows(inp.value));
      renderRows('');
      wrap.appendChild(tbl);
      body.append(bar, wrap);
    });

    // 2. Complete Camera Body & Lens Inventory
    makePanel('Complete camera body & optical lens inventory', `${APP.cameras.length} bodies · ${APP.lenses.length} lenses`, body => {
      const h1 = h('div', 'mono', 'CAMERA BODIES (≥15 ASSETS)');
      h1.style.cssText = 'margin:0.65rem 0 0.25rem;font-size:0.69rem;color:var(--fg-3);font-weight:600;';
      const w1 = h('div', 'ph-tbl-wrap');
      const t1 = h('table', 'ph-tbl');
      t1.innerHTML = '<thead><tr><th>Camera / Source</th><th class="num">Total</th><th class="num">GB</th><th>Years</th><th class="num">Med Lag</th><th class="num">Aes</th><th class="num">Comp</th><th class="num">Share%</th><th class="num">Edit%</th></tr></thead><tbody></tbody>';
      const tb1 = t1.querySelector('tbody');
      APP.cameras.forEach(c => {
        tb1.insertAdjacentHTML('beforeend',
          `<tr><td class="strong">${esc(c.model)}</td>` +
          `<td class="num">${fmtInt(c.count)}</td>` +
          `<td class="num">${c.gb.toFixed(2)}</td>` +
          `<td class="mono">${esc(c.span)}</td>` +
          `<td class="num">${fmtLag(c.med_lag_s)}</td>` +
          `<td class="num">${c.aes !== null ? c.aes.toFixed(3) : '—'}</td>` +
          `<td class="num">${c.comp !== null ? (c.comp >= 0 ? '+' : '') + c.comp.toFixed(3) : '—'}</td>` +
          `<td class="num">${c.share_pct.toFixed(1)}%</td>` +
          `<td class="num">${c.edit_pct.toFixed(1)}%</td></tr>`);
      });
      w1.appendChild(t1);

      const h2 = h('div', 'mono', 'TOP 25 OPTICAL LENSES (EXIF ZLENSMODEL)');
      h2.style.cssText = 'margin:0.9rem 0 0.25rem;font-size:0.69rem;color:var(--fg-3);font-weight:600;';
      const w2 = h('div', 'ph-tbl-wrap');
      const t2 = h('table', 'ph-tbl');
      t2.innerHTML = '<thead><tr><th>Lens Model</th><th class="num">Photos</th><th class="num">Share</th><th class="num">Med 35mm</th><th class="num">Med f/</th><th class="num">Med ISO</th><th class="num">Aes</th></tr></thead><tbody></tbody>';
      const tb2 = t2.querySelector('tbody');
      APP.lenses.forEach(l => {
        tb2.insertAdjacentHTML('beforeend',
          `<tr><td class="strong">${esc(l.name)}</td>` +
          `<td class="num">${fmtInt(l.count)}</td>` +
          `<td class="num">${l.pct.toFixed(1)}%</td>` +
          `<td class="num">${l.med_fl ? l.med_fl + 'mm' : '—'}</td>` +
          `<td class="num">${l.med_ap ? 'f/' + l.med_ap.toFixed(1) : '—'}</td>` +
          `<td class="num">${l.med_iso ? fmtInt(l.med_iso) : '—'}</td>` +
          `<td class="num">${l.aes !== null ? l.aes.toFixed(3) : '—'}</td></tr>`);
      });
      w2.appendChild(t2);
      body.append(h1, w1, h2, w2);
    });

    // 3. Top 60 On-Device Apple Vision Tags
    makePanel('Top 60 on-device Apple Vision scene tags', `${fmtInt(D.meta.scene_tags_total)} total tag rows`, body => {
      const bar = h('div', 'ph-app-bar');
      const inp = h('input', 'ph-app-search');
      inp.type = 'search'; inp.placeholder = 'Filter Vision tags (e.g. mountain, food, sky)…';
      inp.setAttribute('aria-label', 'Filter Apple Vision tags');
      const cntLbl = h('span', 'mono', `${APP.vision_top.length} tags`);
      cntLbl.style.cssText = 'font-size:0.71rem;color:var(--fg-3);';
      bar.append(inp, cntLbl);
      const wrap = h('div', 'ph-tbl-wrap');
      const tbl = h('table', 'ph-tbl');
      tbl.innerHTML = '<thead><tr><th>Vision Label</th><th class="num">Dedicated</th><th class="num">iPhone</th><th class="num">Camera Skew</th><th class="num">Avg Aesthetic</th></tr></thead><tbody></tbody>';
      const tbody = tbl.querySelector('tbody');

      const renderRows = q => {
        const ql = (q || '').trim().toLowerCase();
        const rows = ql ? APP.vision_top.filter(v => (v.label.toLowerCase().includes(ql) || zhT(v.label).toLowerCase().includes(ql))) : APP.vision_top;
        cntLbl.textContent = `${rows.length} of ${APP.vision_top.length} top tags`;
        tbody.innerHTML = '';
        rows.forEach(v => {
          const mag = Math.max(v.ratio, 1 / v.ratio);
          const cls = Math.abs(v.log2) < 0.35 ? 'neu' : (v.log2 > 0 ? 'ded' : 'iph');
          const dir = cls === 'neu' ? '≈1× even' : (v.log2 > 0 ? `${mag.toFixed(1)}× Dedicated` : `${mag.toFixed(1)}× iPhone`);
          tbody.insertAdjacentHTML('beforeend',
            `<tr><td class="strong">${esc(v.label)}</td>` +
            `<td class="num">${fmtInt(v.ded)} (${v.ded_pct}%)</td>` +
            `<td class="num">${fmtInt(v.iph)} (${v.iph_pct}%)</td>` +
            `<td class="num"><span class="ph-skew-pill ${cls}">${dir}</span></td>` +
            `<td class="num">${v.avg_aes.toFixed(3)}</td></tr>`);
        });
      };
      inp.addEventListener('input', () => renderRows(inp.value));
      renderRows('');
      wrap.appendChild(tbl);
      body.append(bar, wrap);
    });

    // 4. All 14 CLIP ViT-B/32 Visual Continents
    makePanel('All 14 CLIP ViT-B/32 visual continents & cluster stats', `25,515 vectors · 512-d → PCA(50) → t-SNE`, body => {
      const wrap = h('div', 'ph-tbl-wrap');
      const tbl = h('table', 'ph-tbl');
      tbl.innerHTML = '<thead><tr><th>Visual Continent</th><th class="num">Photos</th><th class="num">Dedicated %</th><th class="num">Apple Aes</th><th class="num">CLIP Aes</th><th>Top Apple Vision Tags</th><th>Palette</th></tr></thead><tbody></tbody>';
      const tbody = tbl.querySelector('tbody');
      [...E.clusters].sort((a, b) => b.avg_aes - a.avg_aes).forEach(cl => {
        const tr = h('tr');
        const tdN = h('td');
        const btn = h('button', 'app-fly', cl.name);
        btn.type = 'button';
        btn.addEventListener('click', () => jumpTo('ph-embedding', `cluster-${cl.id}`));
        tdN.appendChild(btn);
        tr.appendChild(tdN);
        tr.insertAdjacentHTML('beforeend',
          `<td class="num strong">${fmtInt(cl.count)}</td>` +
          `<td class="num">${cl.ded_pct.toFixed(1)}%</td>` +
          `<td class="num">${cl.avg_aes.toFixed(3)}</td>` +
          `<td class="num">${(cl.avg_clip_aes || 0) >= 0 ? '+' : ''}${(cl.avg_clip_aes || 0).toFixed(3)}</td>` +
          `<td>${esc(cl.top_tags.map(t => zhT(t)).join(window.zhT ? '、' : ', '))}</td>` +
          `<td>${swatchesHtml(cl.pal)}</td>`);
        tbody.appendChild(tr);
      });
      wrap.appendChild(tbl);
      body.appendChild(wrap);
    });

    // 5. SQLite Schema & WebGL2 / WebP Efficiency Budget
    const eff = APP.efficiency;
    makePanel('Photos.sqlite schema & WebGL2 / WebP efficiency architecture', `${eff.t0_mb} MB upfront · ${eff.pyramid_total_mb} MB full 25k pyramid`, body => {
      const chips = h('div', 'ph-chips');
      [
        ['blue', 'Initial Transfer', `${(eff.t0_mb + (eff.bin_kb + (eff.geo_kb || 0) + 127) / 1024 + 0.20).toFixed(2)} MB`, `Tier-0 25k mosaic + 34B binary + 16k GPS + 50m map + JSON`],
        ['teal', 'Lazy Zoom Tiles', `${eff.t1_avg_kb} KB / tile`, `${eff.t1_tiles} Morton spatial tiles (${eff.t1_px}px) · ${eff.t1_mb} MB total`],
        ['amber', 'Zero Subsampling', '100% points', `25,515 photos + 17,151 GPS + 23,475 exposures live`],
        ['red', 'Binary Packing', `${eff.bin_bytes_per_photo} B + ${eff.geo_bytes_per_pt || 14} B`, `${eff.bin_kb} KB photo atlas + ${eff.geo_kb || 234.5} KB GPS binary`],
      ].forEach(([cls, k, v, s]) => {
        const c = h('div', `ph-chip ${cls}`);
        c.append(h('span', 'k', k), h('span', 'v', v), h('span', 's', s));
        chips.appendChild(c);
      });
      body.appendChild(chips);

      const hSql = h('div', 'mono', 'MEASURED PHOTOS.SQLITE TABLES (APFS READ-ONLY CLONE)');
      hSql.style.cssText = 'margin:0.75rem 0 0.25rem;font-size:0.69rem;color:var(--fg-3);font-weight:600;';
      const wrap = h('div', 'ph-tbl-wrap');
      const tbl = h('table', 'ph-tbl');
      tbl.innerHTML = '<thead><tr><th>SQLite Table</th><th class="num">Row Count</th><th>Forensic Role</th></tr></thead><tbody></tbody>';
      const tbody = tbl.querySelector('tbody');
      APP.sqlite_tables.forEach(t => {
        tbody.insertAdjacentHTML('beforeend',
          `<tr><td class="mono strong">${esc(t.table)}</td>` +
          `<td class="num">${fmtInt(t.rows)}</td>` +
          `<td>${esc(t.role)}</td></tr>`);
      });
      wrap.appendChild(tbl);
      body.append(hSql, wrap);
    });
  }

  /* =========================================================================
     Bootstrap: Fetch overview.json + atlas25k.bin in parallel!
     ========================================================================= */
  const BUILDERS = {
    storage: buildStorage,
    embedding: buildEmbedding,
    timeline: buildTimeline,
    atlas: buildAtlas,
    optics: buildOptics,
    clocks: buildClocks,
    vision: buildVision,
    ai: buildAI,
  };

  function boot() {
    const figs = [...document.querySelectorAll('figure.fig.ph[data-ph]')];
    if (!figs.length) return;
    const jsonSrc = figs[0].getAttribute('data-src');
    if (!jsonSrc) return;
    const binSrc = jsonSrc.replace(/overview\.json$/, 'atlas25k.bin');
    const geoSrc = jsonSrc.replace(/overview\.json$/, 'geo16k.bin');
    const latSrc = jsonSrc.replace(/overview\.json$/, 'latent3d.bin');
    const worldSrc = jsonSrc.replace(/overview\.json$/, 'world_geo.json');

    // A link pressed before the data is here still goes to its figure, and does its job once the figure can.
    let apis = null, early = null;
    const run = a => {
      const id = (a.getAttribute('href') || '').slice(1);
      const api = apis[id];
      if (!api) return;
      api.act(a.getAttribute('data-do'));
      const target = document.getElementById(id);
      if (announcers.has(target)) announcers.get(target)();
    };
    document.querySelectorAll('a.act[data-do]').forEach(a => {
      a.addEventListener('click', e => {
        const target = document.getElementById((a.getAttribute('href') || '').slice(1));
        if (!target || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
        if (apis) run(a); else early = a;
      });
    });

    Promise.all([
      fetch(jsonSrc).then(r => { if (!r.ok) throw new Error(`JSON HTTP ${r.status}`); return r.json(); }),
      fetch(binSrc).then(r => { if (!r.ok) throw new Error(`BIN HTTP ${r.status}`); return r.arrayBuffer(); }),
      fetch(geoSrc).then(r => { if (!r.ok) throw new Error(`GEO HTTP ${r.status}`); return r.arrayBuffer(); }),
      fetch(latSrc).then(r => { if (!r.ok) throw new Error(`LATENT3D HTTP ${r.status}`); return r.arrayBuffer(); }),
      fetch(worldSrc).then(r => { if (!r.ok) throw new Error(`WORLD HTTP ${r.status}`); return r.json(); }),
    ]).then(async ([D, buf, geoBuf, latBuf, worldRaw]) => {
      const gc = D.embedding && D.embedding.tiles ? D.embedding.tiles.grid_cols : 200;
      const gr = D.embedding && D.embedding.tiles ? D.embedding.tiles.grid_rows : 128;
      const cRng = D.embedding && D.embedding.clip_aes_range ? D.embedding.clip_aes_range : [-0.12, 0.14];
      const BIN = parseAtlasBin(buf, gc, gr, cRng);
      const LAT = await window.inTurn(() => parseLatentBin(latBuf, BIN.n));
      BIN.z3 = LAT.z3; BIN.nn = LAT.nn; BIN.nnSim = LAT.nnSim;
      const GEO = await window.inTurn(() => parseGeoBin(geoBuf));
      const WORLD = await window.inTurn(() => decodeWorldGeo(worldRaw));
      // Each figure is built the first time it is near the viewport or something calls its API,
      // so the thumbnail sheets load only for readers who get that far.
      const built = {};
      apis = {};
      const galaxy = figs.find(f => f.getAttribute('data-ph') === 'embedding');
      const build = fig => {
        if (fig.id in built) return built[fig.id];
        built[fig.id] = { act() {} };
        if (galaxy && fig !== galaxy && fig.getAttribute('data-ph') !== 'storage') build(galaxy);
        try {
          built[fig.id] = BUILDERS[fig.getAttribute('data-ph')](fig, D, BIN, GEO, WORLD);
          fig.classList.add('ready');
        } catch (err) {
          console.error(`Failed to build #${fig.id}:`, err);
          window.figureFailed(fig);
        }
        return built[fig.id];
      };
      figs.forEach(fig => {
        Object.defineProperty(apis, fig.id, { enumerable: true, get: () => build(fig) });
        window.whenNear(fig, () => {
          if (galaxy && fig.getAttribute('data-ph') !== 'storage') build(galaxy);
          window.inTurn(() => build(fig));
        });
      });
      window.addEventListener('beforeprint', () => figs.forEach(build));
      const appHost = document.getElementById('ph-appendix');
      if (appHost) window.inTurn(() => buildAppendix(appHost, D, apis));
      window.__phApis = apis;

      if (early) run(early);
    }).catch(err => {
      console.error('Failed to load Apple Photos data:', err);
      figs.forEach(f => window.figureFailed(f));
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

// "Phone or camera?", the first figure. It has its own small files (guess.json and guess.webp, both cut from the public
// tiles by _tools/photos-demo/build_guess.py), so it can be played before the rest of the data has arrived.
(function () {
  'use strict';
  const fig = document.getElementById('ph-guess');
  if (!fig) return;
  const zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => zh ? cn : en;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const src = fig.dataset.src, body = fig.querySelector('.phg-body');
  const KIND = [L('phone', '手机'), L('camera', '相机'), L('neither', '都不是')];
  const sheet = new Image();
  const arrived = new Promise((yes, no) => { sheet.onload = yes; sheet.onerror = () => no(new Error('guess.webp')); });
  sheet.src = src.replace(/json$/, 'webp');

  Promise.all([fetch(src).then(r => { if (!r.ok) throw new Error('guess.json ' + r.status); return r.json(); }), arrived]).then(([D]) => {
    const N = D.rows.length;
    let at = 0, done = false, mine = 0, theirs = 0;
    const big = el('canvas', 'phg-big'); big.setAttribute('role', 'img');
    const like = el('div', 'phg-like'), likeTitle = el('p', 'q-label'), row = el('div', 'phg-three');
    const small = [0, 1, 2].map(() => {
      const box = el('div', 'phg-one'), c = el('canvas'), t = el('span', '', '?');
      c.setAttribute('aria-hidden', 'true'); box.append(c, t); row.append(box); return { c, t };
    });
    like.append(likeTitle, row);
    const top = el('div', 'phg-top'); top.append(big, like);
    const say = el('p', 'q-say'); say.setAttribute('role', 'status');
    const bar = el('div', 'q-bar');
    const choice = [0, 1].map(k => { const b = el('button', 'q-btn', [L('My phone', '手机拍的'), L('A camera', '相机拍的')][k]); b.type = 'button'; b.addEventListener('click', () => answer(k)); return b; });
    const next = el('button', 'q-go'); next.type = 'button';
    const score = el('span', 'q-label phg-score');
    bar.append(...choice, next, score);
    body.replaceChildren(top, say, bar);

    function paint(c, col) {
      const d = Math.min(3, window.devicePixelRatio || 1), w = c.clientWidth, s = Math.round(w * d);
      if (!s) return;
      if (c.width !== s) c.width = c.height = s;
      const g = c.getContext('2d');
      g.clearRect(0, 0, s, s);
      if (col < 0) return;
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(sheet, col * 40, at * 40, 40, 40, 0, 0, s, s);
    }
    const draw = () => { paint(big, 0); small.forEach((m, i) => paint(m.c, done ? i + 1 : -1)); };

    function show() {
      const kinds = D.rows[at];
      choice.forEach(b => { b.hidden = done; }); next.hidden = !done;
      small.forEach((m, i) => { m.t.textContent = done ? KIND[kinds[i + 1]] : '?'; m.c.classList.toggle('empty', !done); });
      likeTitle.textContent = L('Its look-alikes', '和它相似的三张');
      big.setAttribute('aria-label', done ? L(`Photo ${at + 1}, taken with ${kinds[0] ? 'a camera' : 'my phone'}`, `第 ${at + 1} 张，${kinds[0] ? '相机' : '手机'}拍的`) : L(`Photo ${at + 1} of ${N}, 40 pixels wide`, `第 ${at + 1} 张，共 ${N} 张，宽 40 像素`));
      if (!done) say.textContent = L(`Photo ${at + 1} of ${N}. Did I take it with my phone or with a camera?`, `第 ${at + 1} 张，共 ${N} 张。是手机拍的，还是相机拍的？`);
      const played = at + (done ? 1 : 0);
      score.textContent = played ? L(`You ${mine} of ${played} · Look-alikes ${theirs} of ${played}`, `你答对 ${mine} / ${played} · 相似照片答对 ${theirs} / ${played}`) : '';
      next.textContent = at + 1 < N ? L('Next photo', '下一张') : L('Start again', '从头再来');
      draw();
    }
    function answer(k) {
      if (done) return;
      const kinds = D.rows[at], truth = kinds[0], votes = kinds.slice(1).filter(v => v === 1).length, phones = kinds.slice(1).filter(v => v === 0).length;
      const they = votes > phones ? 1 : 0, ok = k === truth, fine = they === truth, tally = `${Math.max(votes, phones)}`, rest = `${Math.min(votes, phones)}`;
      done = true; if (ok) mine++; if (fine) theirs++;
      show();
      const first = L(`${ok ? 'Right' : 'No'}, it was ${truth ? 'a camera' : 'my phone'}.`, `${ok ? '对了' : '不对'}，是${KIND[truth]}拍的。`);
      const second = L(` The look-alikes say ${KIND[they]}, ${tally} to ${rest}, and they’re ${fine ? 'right' : 'wrong'}${ok === fine ? ' too' : ''}.`, `相似的三张以 ${tally} 比 ${rest} 猜${KIND[they]}，${ok === fine ? '也' : '却'}${fine ? '对了' : '错了'}。`);
      const last = at + 1 === N ? L(` Over all ${D.all.toLocaleString('en-US')} phone and camera photos they are right ${Math.round(D.right_pct)}% of the time. Saying “phone” every time would get ${Math.round(D.phone_pct)}%.`, `在全部 ${D.all.toLocaleString('en-US')} 张手机和相机照片上，它们的正确率是 ${Math.round(D.right_pct)}%。每次都猜手机，能对 ${Math.round(D.phone_pct)}%。`) : '';
      say.textContent = first + second + last;
      next.focus({ preventScroll: true });
    }
    next.addEventListener('click', () => {
      if (at + 1 < N) at++; else { at = 0; mine = theirs = 0; }
      done = false; show(); choice[0].focus({ preventScroll: true });
    });
    fig.classList.add('ready');
    show();
    if (window.ResizeObserver) { let w = 0; new ResizeObserver(() => { if (big.clientWidth !== w) { w = big.clientWidth; draw(); } }).observe(big); }
  }).catch(err => { console.error(err); window.figureFailed(fig); });
})();
