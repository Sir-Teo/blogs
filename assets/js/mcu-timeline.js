/* =========================================================================
   The MCU as one branching timeline. No dependencies.

   WebGL2 draws one matte line per reality: a triangle strip with no vertex
   data whose curve is computed in the vertex shader. A 2D canvas on top draws
   splits, endings, moments, cards, names and the groups of sub-branches. The
   panel, the controls and the lists are ordinary DOM. Nothing is redrawn while
   nothing moves.

   Two cameras share one data set. "Map" is flat: time runs right, each reality
   has a lane. "Fly" rolls the lanes into a tube around the main line and
   travels along it. uMix blends between them, so switching is a morph.
   ========================================================================= */
(function () {
  'use strict';
  const fig = document.getElementById('mcu-timeline');
  if (!fig) return;

  const TAU = Math.PI * 2, KX = 1.25, AHEAD = 3.6;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a || 1e-6), 0, 1); return t * t * (3 - 2 * t); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const css = (c, a) => `rgba(${c.map(v => Math.round(v * 255)).join(',')},${a})`;
  const SANS = getComputedStyle(document.body).getPropertyValue('--font-sans') || 'system-ui, sans-serif';

  /* ------------------------------------------------------------- shaders */
  const COMMON = `#version 300 es
  precision highp float;
  uniform vec2 uRes; uniform float uPx, uMix, uCx;
  uniform vec4 uMap;               // centre x, px per unit, y of lane 0, px per lane
  uniform vec3 uEye, uR, uU, uF; uniform float uFoc, uMidY;
  uniform vec2 uGrid;              // first sample, spacing
  vec2 tube(float L){ float a = L/10.5*3.14159265, m = abs(L);
    float r = 1.6*smoothstep(0.,1.,m) + .3*m; return r*vec2(sin(a), cos(a)); }
  // Screen position (device px) in xy, depth fade in z, px scale in w.
  vec4 place(float x, float lane){
    vec2 map = vec2(uCx + (x-uMap.x)*uMap.y, uMap.z + lane*uMap.w);
    if (uMix <= 0.) return vec4(map, 1., 1.);
    vec2 c = tube(lane);
    vec3 p = vec3(x*${KX.toFixed(2)}, -c.x, c.y) - uEye;
    float d = dot(p,uF), dd = max(d,.12);
    vec2 fly = vec2(uCx + uFoc*dot(p,uR)/dd, uMidY - uFoc*dot(p,uU)/dd);
    float fog = smoothstep(.15,1.3,d) * exp(-max(d-5.,0.)*.055) * (1.-smoothstep(40.,54.,d));
    return vec4(mix(map,fly,uMix), mix(1.,fog,uMix), mix(1., clamp(4.6/dd,.35,3.4), uMix));
  }
  void strip(vec4 A, vec4 B, float side, float w){
    vec2 t = B.xy-A.xy; float l = length(t); vec2 n = l>1e-4 ? vec2(-t.y,t.x)/l : vec2(0.,1.);
    vec2 p = A.xy + n*side*w*A.w*uPx;
    gl_Position = vec4(p/uRes*vec2(2.,-2.)+vec2(-1.,1.), 0., 1.);
  }`;
  const FRAG = `#version 300 es
  precision highp float; in float vS, vW; in vec4 vC; out vec4 o;
  void main(){ o = vec4(vC.rgb, 1.) * vC.a * clamp((1.-abs(vS))*vW, 0., 1.); }`;
  const STRAND = COMMON + `
  uniform vec3 uLane;              // parent lane, own lane, end lane
  uniform vec4 uSpan;              // start, end, width of split, width of ending
  uniform vec2 uSeen;              // told so far
  uniform vec2 uHalf;              // from here to here the line is half as wide
  uniform float uTail, uGlow, uW; uniform vec3 uCol;
  out float vS, vW; out vec4 vC;
  float laneAt(float x){ float L = mix(uLane.x,uLane.y,smoothstep(uSpan.x,uSpan.x+uSpan.z,x));
    return mix(L,uLane.z,smoothstep(uSpan.y-uSpan.w,uSpan.y,x)); }
  void main(){
    float i = float(gl_VertexID/2), side = gl_VertexID%2==0 ? -1. : 1.;
    float x = clamp(uGrid.x+i*uGrid.y, max(uSpan.x,uSeen.x), min(uSpan.y,uSeen.y)), h = uGrid.y*.5;
    vec4 A = place(x,laneAt(x)), B = place(x+h,laneAt(x+h));
    float w = uW*mix(1.,.5,smoothstep(uHalf.x,uHalf.x+.25,x)*(1.-smoothstep(uHalf.y-.25,uHalf.y,x)));
    strip(A,B,side,w); vS = side; vW = w*A.w*uPx;
    vC = vec4(uCol, uGlow*A.z*mix(1.,.25,uTail*smoothstep(uSpan.y-uSpan.w,uSpan.y,x)));
  }`;

  function program(gl, v, f) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); }
    return { p, u };
  }

  // On the Chinese page the texts come translated. Only the marks between two of them, and line breaks, are set here.
  const tr = window.zhT || String, cn = /^zh/.test(document.documentElement.lang), comma = cn ? '，' : ', ', stop = cn ? '。' : '. ', gap = cn ? '' : ' ';

  // The map comes first; the descriptions are a second, larger file, fetched once the reader turns to the map or the list.
  const load = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  // A link pressed before the map is ready goes to the figure at once and does its work later.
  let early = null;
  const hold = ev => { const a = ev.target.closest('a[data-mt]'); if (!a) return; ev.preventDefault(); early = a; fig.scrollIntoView(); };
  document.addEventListener('click', hold);
  load(fig.dataset.src)
    .then(D => window.inTurn(() => { new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); return D; }))   // the first date loads the browser's date formats
    .then(D => window.inTurn(() => { start(D); document.removeEventListener('click', hold); if (early) early.click(); }))
    .catch(e => { document.removeEventListener('click', hold); const l = fig.querySelector('.mt-loading'); if (l) l.remove(); window.figureFailed(fig); console.error(e); });

  function start(D) {
    /* ------------------------------------------------------------- model */
    const S = {}, E = {}, P = D.people; let WAIT = 'The description is loading…';
    D.events.forEach(e => e.text = WAIT); D.groups.forEach(b => b.rows.forEach(w => w[3] = WAIT));
    D.strands.forEach((s, i) => { S[s.id] = s; s.k = i; s.rgb = rgb(s.c); s.ev = []; s.seen = [0, 0]; s.glow = 0; });
    const relDay = k => D.sources[k][1];
    const SRC = Object.keys(D.sources).sort((a, b) => relDay(a) < relDay(b) ? -1 : relDay(a) > relDay(b) ? 1 : 0);
    const srcIdx = {}; SRC.forEach((k, i) => srcIdx[k] = i);
    const EV = D.events, LAST = SRC.length - 1, PRE = srcIdx.dd - 1;
    EV.forEach((e, i) => { E[e.id] = e; e.n = i; e.rel = srcIdx[e.src]; e.from = []; S[e.s].ev.push(e); e.hue = (e.n * .618) % 1; e.a = 0; e.ox = 0; e.oy = 0; e.ca = 0; });
    EV.forEach(e => (e.to || []).forEach(t => E[t].from.push(e.id)));
    const FATE = { merged: 1, pruned: 2, destroyed: 3, collapse: 3 };
    D.strands.forEach(s => {
      const xs = s.ev.map(e => e.x), last = Math.max(...xs), first = Math.min(...xs), big = s.id === '616' || s.id === 'battle';
      if (s.a == null) s.a = first - (s.id === '616' ? 1 : 3);
      if (s.id === 'battle') s.a = S['616'].b - .2;
      s.end = s.b; if (s.b == null || s.b < last) s.b = last + (s.id === 'battle' ? 5 : 3.5);
      s.laneP = s.p ? S[s.p].lane : s.lane; s.laneE = s.lane;
      if (s.fate === 'merged') s.laneE = 0;
      if (s.fate === 'restored') s.laneE = s.laneP;
      const len = Math.max(s.b - s.a, .5);
      const dl = Math.abs(s.lane - s.laneP);
      if (s.p && len < 2 + dl * .9) s.b = s.a + 2 + dl * .9;
      s.split = s.p ? Math.min((s.b - s.a) * .75, 1.8 + .95 * dl) : .01;
      if (s.p) { let q = s.a + s.split * .72; for (const e of s.ev) { if (e.x < q) e.x = q; q = e.x + .5; } s.b = Math.max(s.b, q + .8); }   // keep moments off the trunk
      s.close = s.id === '616' ? .6 : s.fate === 'merged' ? 4 : s.fate === 'restored' ? Math.max(1, len * .45) : Math.min(len * .6, FATE[s.fate] ? 1.8 : 2.6);
      if (s.fate === 'restored') { s.b = Math.max(s.b, last + 1.8); s.close = 1.6; }
      s.fateN = FATE[s.fate] || (s.fate === 'restored' ? 1 : s.fate === 'open' ? 9 : 0);
      s.big = big; { const l = s.rgb[0] * .3 + s.rgb[1] * .59 + s.rgb[2] * .11, q = big ? .3 : .2; s.rgb = s.rgb.map(v => mix(v, l, q) * (big ? .84 : .9)); s.c = '#' + s.rgb.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); }
    });
    const laneAt = (s, x) => mix(mix(s.laneP, s.lane, smooth(s.a, s.a + s.split, x)), s.laneE, smooth(s.b - s.close, s.b, x));
    // In the tunnel, moments on the main braid line both sides of the flight path.
    S['616'].ev.concat(S.battle.ev).forEach((e, i) => { const sd = i % 2 ? 1 : -1, el = [-.12, .42, .12, .62, -.3, .3][i % 6]; e.f3 = [Math.sin(el) * 1.75, sd * Math.cos(el) * 1.75]; e.f2 = [Math.sin(el) * .2, sd * Math.cos(el) * .2]; });

    // Groups of sub-branches: each is a stem off its moment with a numbered disc, which opens into a fan.
    let shield = true; try { shield = localStorage.getItem('mt-doomsday') !== '1'; } catch (e) { /* private mode */ }
    const B = D.groups;
    const place = () => { const taken = [];
      B.forEach(b => {
        const e = E[b.at], s = S[e.s], L0 = laneAt(s, e.x); b.e = e; b.rel = srcIdx[b.src]; b.rgb = s.rgb;
        let best = null;
        for (let k = 1; k < 10; k++) for (const sg of [-1, 1]) {
          const L = Math.round(L0) + sg * (k + .5); if (Math.abs(L) > 9.6 || Math.abs(L) < 1.4) continue;
          const x = e.x + 1.4 + .3 * Math.abs(L - L0); let cost = 2 * Math.abs(L - L0);
          for (const o of D.strands) if (o.a - 1 < x + 7 && o.b + 1 > x - 1) { const d = Math.abs(L - laneAt(o, clamp(x, o.a, o.b))); if (d < .75) cost += 5; }
          for (const o of taken) if (Math.abs(o.x - x) < 14 && Math.abs(o.L - L) < 1.1) cost += 25;
          if (!best || cost < best.cost) best = { cost, L, x };
        }
        b.L = best.L; b.x = best.x; taken.push(b);
        if (shield && b.rel <= PRE) b.x = Math.min(b.x, D.wall - 5.5);            // the wall would cover its disc
      }); };
    place();
    // Storylines: an ordered walk through moments of many titles.
    const TALES = D.tales, TALE = {}, inTales = {};
    TALES.forEach(q => { TALE[q.id] = q; q.rgb = rgb(q.c); q.at = {}; q.s.forEach((id, i) => { q.at[id] = i; (inTales[id] = inTales[id] || []).push(q); }); q.text = WAIT; q.why = []; });
    // The whole story in chapters: text beside the map, which follows along.
    const CH = D.chapters, CHI = {}; CH.forEach((c, i) => { CHI[c.id] = c; c.n = i + 1; c.at = new Set(c.ev); c.num = Object.fromEntries(c.ev.map((q, k) => [q, k])); c.p = []; });
    // Which titles lead to which: every link that crosses from one title to another.
    const NEAR = {}; SRC.forEach(k => NEAR[k] = { in: {}, out: {} }); const CROSS = [];
    EV.forEach(e => (e.to || []).forEach(i => { const o = E[i]; if (o.src === e.src) return; CROSS.push([e, o]); NEAR[e.src].out[o.src] = (NEAR[e.src].out[o.src] || 0) + 1; NEAR[o.src].in[e.src] = (NEAR[o.src].in[e.src] || 0) + 1; }));
    const WORLDS = D.strands.length + B.reduce((n, b) => n + b.rows.length, 0);

    /* --------------------------------------------------------------- dom */
    fig.classList.add('ready');
    const stage = document.createElement('div'); stage.className = 'mt-stage'; stage.tabIndex = 0;
    stage.setAttribute('role', 'application');
    stage.setAttribute('aria-label', 'Interactive Marvel timeline. Left and right arrows step through moments, plus and minus zoom, F switches view, space plays. A text version follows the figure.');
    const ic = { play: '<path d="M6 4l10 6-10 6z"/>', pause: '<path d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z"/>', full: '<path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5" fill="none" stroke="currentColor" stroke-width="1.8"/>', titles: '<path d="M3 4h6v5H3zM11 4h6v5h-6zM3 11h6v5H3zM11 11h6v5h-6z"/>', tales: '<path d="M3 15.5c5 0 3-11 7-11s2 11 7 11" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="3" cy="15.5" r="2"/><circle cx="10" cy="4.5" r="2"/><circle cx="17" cy="15.5" r="2"/>', links: '<path d="M2 14C5 4 9 4 11 14M7 14c3-7 8-7 11 0" fill="none" stroke="currentColor" stroke-width="1.6"/>', worlds: '<path d="M2 10h6c4 0 4-5.5 8-5.5h2M8 10c4 0 4 5.5 8 5.5h2" fill="none" stroke="currentColor" stroke-width="1.8"/>', plus: '<path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="1.8"/>', minus: '<path d="M4 10h12" stroke="currentColor" stroke-width="1.8"/>', x: '<path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.8"/>', l: '<path d="M12.5 4l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8"/>', r: '<path d="M7.5 4l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8"/>' };
    const svg = n => `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="currentColor">${ic[n]}</svg>`;
    stage.innerHTML = `
      <canvas class="mt-gl" aria-hidden="true"></canvas><canvas class="mt-2d" aria-hidden="true"></canvas>
      <div class="mt-top">
        <div class="mt-find"><input type="text" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="mt-opts" placeholder="Search characters, titles, moments" aria-label="Search characters, objects, titles, realities and moments" autocomplete="off" spellcheck="false"><ul id="mt-opts" role="listbox" hidden></ul></div>
        <div class="mt-follow" hidden><i></i><b></b><span></span><button type="button" aria-label="Stop following">${svg('x')}</button></div>
        <button type="button" class="mt-b mt-go" data-chap="">Read the story</button>
        <button type="button" class="mt-b mt-all mt-tales" data-lib="tales" aria-haspopup="dialog" aria-label="${TALES.length} storylines" title="${TALES.length} storylines">${svg('tales')}<span>${TALES.length} storylines</span></button>
        <button type="button" class="mt-b mt-all mt-titles" data-lib="titles" aria-haspopup="dialog" aria-label="All ${SRC.length} titles" title="All ${SRC.length} titles">${svg('titles')}<span>All ${SRC.length} titles</span></button>
        <button type="button" class="mt-b mt-all mt-worlds" data-lib="worlds" aria-haspopup="dialog" aria-label="All ${WORLDS} realities" title="All ${WORLDS} realities">${svg('worlds')}<span>All ${WORLDS} realities</span></button>
        <span class="mt-gap"></span>
        <div class="mt-seg" role="group" aria-label="View"><button type="button" data-m="0" aria-pressed="true">Map</button><button type="button" data-m="1" aria-pressed="false">Fly through</button></div>
        <button type="button" class="mt-b mt-play" aria-label="Play the story">${svg('play')}</button>
        <button type="button" class="mt-b mt-full" aria-label="Full screen">${svg('full')}</button>
      </div>
      <div class="mt-now" aria-hidden="true"></div>
      <div class="mt-wall" hidden><p><b>Avengers: Doomsday</b> starts here.</p><button type="button">Show what happens</button></div>
      <aside class="mt-panel" aria-live="polite" hidden></aside>
      <section class="mt-lib" role="dialog" aria-label="Storylines, titles and realities" hidden></section>
      <div class="mt-foot">
        <div class="mt-told"><label><span>As told up to</span><input type="range" min="0" max="${LAST}" step="1" value="${PRE}" aria-label="Show only what had been told by this release"></label><output></output><button type="button" class="mt-replay">Replay<span> by release</span></button><button type="button" class="mt-web" aria-pressed="false" aria-label="Show how the titles connect" title="Show how the titles connect">${svg('links')}<span>Connections</span></button><div class="mt-zoom"><button type="button" class="mt-b" aria-label="Zoom in">${svg('plus')}</button><button type="button" class="mt-b" aria-label="Zoom out">${svg('minus')}</button></div></div>
        <canvas class="mt-mini" aria-hidden="true"></canvas>
      </div>`;
    const cap = fig.querySelector('figcaption'), wait = fig.querySelector('.mt-loading');
    if (wait) wait.remove();
    fig.insertBefore(stage, cap);
    const $ = q => stage.querySelector(q);
    const cgl = $('.mt-gl'), c2 = $('.mt-2d'), g = c2.getContext('2d'), mini = $('.mt-mini'), mg = mini.getContext('2d');
    const panel = $('.mt-panel'), input = $('.mt-find input'), opts = $('#mt-opts'), told = $('.mt-told input'), toldOut = $('.mt-told output'), now = $('.mt-now'), wall = $('.mt-wall'), lib = $('.mt-lib'), playB = $('.mt-play'), zoomB = stage.querySelectorAll('.mt-zoom button');

    /* ------------------------------------------------------------- state */
    const st = { x: D.end / 2, z: 5, tx: D.end / 2, tz: 5, m: 0, tm: 0, told: shield ? PRE : LAST, sel: null, hov: null, fol: null, play: 0, grow: reduce ? 1 : 0, open: null, was: null, oa: 0, hg: null, hw: null, web: 0, wa: 0 };
    B.forEach(b => b.a = 0);
    let W = 1, H = 1, CX = 1, sh = 0, mid0 = 1, midT = 1, sheetY = 300, sheetK = 0, dpr = 1, midY = 1, laneH = 1, small = false, dirty = true, relayout = true, hits = [], bitmaps = new Map(), t0 = performance.now(), T = 0, vis = false;
    const mid = () => (W - side()) / 2;                                         // where the centre of the map settles, with or without the panel
    const lim = () => shield ? Math.min(st.told, PRE) : st.told;
    const isTold = e => e.rel <= lim();
    const maxX = () => lim() >= srcIdx.dd ? (st.tm > .5 ? D.end + 3 : Math.max(D.end / 2, D.end + 5 - (W - mid()) * .86 / st.tz)) : D.wall + .4;
    const minX = () => st.tm > .5 ? 0 : Math.min(D.end / 2, mid() * .86 / st.tz - 1);
    const chaps = () => CH.filter(c => !c.sp || !shield);
    const taleOf = () => st.fol && st.fol.t === 'tale' ? TALE[st.fol.k] : null, shown = q => q.s.filter(i => isTold(E[i]));
    const inFol = e => !st.fol || (st.fol.t === 'tale' ? e.id in TALE[st.fol.k].at : st.fol.t === 'chap' ? CHI[st.fol.k].at.has(e.id) : st.fol.t === 'who' ? e.who.includes(st.fol.k) : st.fol.t === 'src' ? e.src === st.fol.k : e.s === st.fol.k);

    /* ---------------------------------------------------------------- gl */
    let gl = null, pS;
    const initGL = () => {
      gl = cgl.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
      if (!gl) return;
      pS = program(gl, STRAND, FRAG);
      gl.bindVertexArray(gl.createVertexArray()); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    };
    try { initGL(); } catch (e) { console.error(e); gl = null; }
    cgl.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; dirty = true; });
    cgl.addEventListener('webglcontextrestored', () => { try { initGL(); } catch (e) { gl = null; } size(); });

    const cam = { eye: [0, 0, 0], r: [0, 0, 1], u: [0, 1, 0], f: [1, 0, 0], foc: 600, midY: 300, off: [0, 0] };
    function aim() {
      const ex = (st.x - AHEAD) * KX, sw = Math.sin(st.x * .045), ey = .85 + .12 * Math.sin(st.x * .07), ez = .3 * sw;
      const n = v => { const l = Math.hypot(...v); return v.map(a => a / l); };
      const f = n([9, .05 - ey, -ez * 1.2]), r = n([-f[2], 0, f[0]]);
      const s = st.sel && S[E[st.sel].s], o = s && Math.abs(s.lane) > 1 ? tube(laneAt(s, E[st.sel].x)).map(v => v * .8) : [0, 0], kk = reduce ? 1 : .07;
      cam.off[0] += (o[0] - cam.off[0]) * kk; cam.off[1] += (o[1] - cam.off[1]) * kk;
      cam.eye = [ex, ey + cam.off[0], ez + cam.off[1]]; cam.f = f; cam.r = r; cam.u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      cam.foc = Math.min(H * .95, W * 1.05); cam.midY = mix(H * .44, (52 + sheetY) / 2, sheetK);
    }
    const tube = L => { const a = L / 10.5 * Math.PI, m = Math.abs(L), r = 1.6 * smooth(0, 1, m) + .3 * m; return [-r * Math.sin(a), r * Math.cos(a)]; };
    function fly(x, yz) {
      const p = [x * KX - cam.eye[0], yz[0] - cam.eye[1], yz[1] - cam.eye[2]], dot = v => p[0] * v[0] + p[1] * v[1] + p[2] * v[2], d = dot(cam.f), q = Math.max(d, .12);
      return [CX + cam.foc * dot(cam.r) / q, cam.midY - cam.foc * dot(cam.u) / q, d];
    }
    const mapX = x => CX + (x - st.x) * st.z, mapY = L => midY + L * laneH, layY = L => midT + L * laneH;
    function at(x, L, yz) {                       // CSS px and depth, blended between the two cameras
      const a = [mapX(x), mapY(L)]; if (st.m <= 0) return [a[0], a[1], 3];
      const b = fly(x, yz || tube(L)), m = ease(st.m);
      return [mix(a[0], b[0], m), mix(a[1], b[1], m), b[2]];
    }
    const ease = m => m * m * (3 - 2 * m);

    function range() {                            // samples that cover what either camera can see
      let a = 1e9, b = -1e9;
      if (st.m < 1) { a = st.x - CX / st.z - .5; b = st.x + (W - CX) / st.z + .5; }
      if (st.m > 0) { a = Math.min(a, st.x - AHEAD - .5); b = Math.max(b, st.x + 42); }
      a = Math.max(a, -3); b = Math.min(b, D.end + 6);
      const want = st.m > 0 ? .13 : (small ? 1.6 : 1.2) / st.z;
      let dx = Math.pow(2, Math.round(Math.log2(Math.max(want, (b - a) / 1400))));
      return [Math.floor(a / dx) * dx, dx, Math.ceil((b - a) / dx) + 2, a, b];
    }
    function common(p, r) {
      const u = p.u; gl.useProgram(p.p);
      gl.uniform2f(u.uRes, W * dpr, H * dpr); gl.uniform1f(u.uPx, dpr); gl.uniform1f(u.uCx, CX * dpr); gl.uniform1f(u.uMix, ease(st.m));
      gl.uniform4f(u.uMap, st.x, st.z * dpr, midY * dpr, laneH * dpr);
      gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uR, cam.r); gl.uniform3fv(u.uU, cam.u); gl.uniform3fv(u.uF, cam.f);
      gl.uniform1f(u.uFoc, cam.foc * dpr); gl.uniform1f(u.uMidY, cam.midY * dpr);
      if (u.uGrid) gl.uniform2f(u.uGrid, r[0], r[1]);
    }
    const ORDER = D.strands.slice().sort((a, b) => a.big - b.big);              // the main line goes on top
    const wide = s => s.big ? 4 : 1.7;                                          // half the width of a line, CSS px
    const half = () => [isTold(E.snap) ? E.snap.x : 1e9, isTold(E.snapback) ? E.snapback.x : 1e9];
    function drawGL() {
      gl.viewport(0, 0, cgl.width, cgl.height); gl.clear(gl.COLOR_BUFFER_BIT);
      const r = range(), u = pS.u, grow = st.grow < 1 ? mix(-2, D.end + 4, st.grow) : 1e9, hf = half(); common(pS, r);
      for (const s of ORDER) {
        if (s.glow < .01 || s.b < r[3] || s.a > r[4]) continue;
        // Only the samples this line covers.
        const i0 = Math.max(0, Math.floor((s.a - r[0]) / r[1]) - 1), i1 = Math.min(r[2], Math.ceil((s.b - r[0]) / r[1]) + 1);
        if (i1 - i0 < 1) continue;
        gl.uniform2f(u.uGrid, r[0] + i0 * r[1], r[1]);
        gl.uniform3f(u.uLane, s.laneP, s.lane, s.laneE); gl.uniform4f(u.uSpan, s.a, s.b, s.split, s.close);
        gl.uniform2f(u.uSeen, s.seen[0], Math.min(s.seen[1], grow));
        gl.uniform2f(u.uHalf, s.id === '616' ? hf[0] : 1e9, s.id === '616' ? hf[1] : 1e9);
        gl.uniform1f(u.uW, wide(s) * mix(1, 1.2, st.m)); gl.uniform1f(u.uTail, s.fateN === 0 ? 1 : 0);
        gl.uniform3fv(u.uCol, s.rgb); gl.uniform1f(u.uGlow, s.glow);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (i1 - i0 + 1) * 2);
      }
    }
    function drawFlat() {                          // no WebGL2: the same paths as plain lines
      g.lineCap = 'round';
      for (const s of ORDER) {
        if (s.glow < .01) continue;
        g.strokeStyle = css(s.rgb, s.glow); g.lineWidth = wide(s) * 2; g.beginPath(); let on = false;
        const a = Math.max(s.a, s.seen[0], st.m > 0 ? st.x - AHEAD + .5 : st.x - CX / st.z), b = Math.min(s.b, s.seen[1], st.m > 0 ? st.x + 36 : st.x + (W - CX) / st.z);
        for (let x = a; x <= b; x += Math.max(.12, 5 / st.z)) { const p = at(x, laneAt(s, x)); if (p[2] < .4) { on = false; continue; } on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; }
        g.stroke();
      }
    }

    /* ------------------------------------------------------------- cards */
    // Every picture is a frame YouTube publishes for an official video, loaded from there.
    const SIZE = [['mqdefault', 'mq1', 'mq2', 'mq3'], ['maxresdefault', 'maxres1', 'maxres2', 'maxres3']];
    const frame = (p, big) => { const [v, f] = p.split('/'); return `https://i.ytimg.com/vi/${v}/${SIZE[big ? 1 : 0][f]}.jpg`; };
    const crop = p => { const [z = 1, , x = .5, y = .5] = D.frames[p] || []; return [z, x, y]; };   // hides black bars and printed words
    const imgs = {};
    function picture(k) {
      if (!imgs[k]) {
        const i = new Image(); i.decoding = 'async'; i.referrerPolicy = 'no-referrer'; imgs[k] = i;
        const done = ok => { i.ok = ok; i.bad = !ok; for (const id of [...bitmaps.keys()]) if (E[id.split(' ')[0]].pic === k) bitmaps.delete(id); kick(); };
        i.onload = () => done(i.naturalWidth > 120); i.onerror = () => done(false); i.src = frame(k);   // a missing frame comes back 120 px wide
      }
      return imgs[k];
    }
    function wrap(ctx, text, w, max) {
      const out = [], words = cn && /[\u3400-\u9fff]/.test(text = tr(text)) ? text.match(/ |[\x21-\x7e]+|[（《“‘]*[^ -~][，。、：；？！）》”’…·]*/g) : 0; let l = '';
      for (const word of words || text.split(' ')) { const t = words ? (l + word).trimStart() : l ? l + ' ' + word : word; if (ctx.measureText(t).width > w && l) { out.push(l); l = word; } else l = t; }
      out.push(l);
      if (out.length > max) { out.length = max; let s = out[max - 1]; while (s && ctx.measureText(s + '…').width > w) s = s.slice(0, -1); out[max - 1] = s.trim() + '…'; }
      return out;
    }
    g.font = `600 12px ${SANS}`;
    const far = () => st.tz < 12 && st.tm < .5 && !st.fol;
    const name = e => D.sources[e.src][0], WIDE = [0, 172, 150, 130];
    // v: 0 a card, 1 the smaller one in the overview, 2 the preview under the pointer
    function dims(e, v) {
      const all = e.dc || (e.dc = {}), key = v + (small ? 's' : ''); if (all[key]) return all[key];
      const w = v === 2 ? 264 : v === 1 ? (small ? 106 : 124) : Math.round(WIDE[e.i] * (small && v !== 3 ? .8 : 1)), p = v === 2 ? 12 : 8;
      const f = v === 2 ? 15 : v === 1 ? 11 : small || e.i === 3 ? 11.5 : 12.5, sf = v === 2 ? 12 : v === 1 ? 10 : 10.5, ih = e.pic && v !== 3 ? Math.round(w * 9 / 16) : 0;                        // 3: without the picture, which the sheet below shows already
      const put = (t, font, n) => { g.font = font; return wrap(g, t, w - p * 2, n); };
      const src = put(name(e), `600 ${sf}px ${SANS}`, 2), ls = put(e.title, `600 ${f}px ${SANS}`, 3), tx = v === 2 ? put(e.text, `400 12.5px ${SANS}`, 3) : [];
      return all[key] = { w, ih, p, f, sf, src, ls, tx, h: Math.ceil(ih + 7 + (ih ? 0 : sf + 4) + src.length * (sf + 2) + ls.length * (f + 2.5) + (tx.length ? 6 + tx.length * 17 : 0) + p - 1) };
    }
    function bitmap(e, v) {
      const key = e.id + ' ' + v;
      let b = bitmaps.get(key); if (b) { bitmaps.delete(key); bitmaps.set(key, b); return b; }
      const d = dims(e, v), q = dpr * (st.m > 0 ? 1.5 : 1), c = document.createElement('canvas'), k = c.getContext('2d'), s = S[e.s], im = d.ih && picture(e.pic);
      c.width = Math.ceil(d.w * q); c.height = Math.ceil(d.h * q); k.scale(q, q);
      k.beginPath(); k.roundRect(.5, .5, d.w - 1, d.h - 1, 7); k.fillStyle = '#0d0f14'; k.fill();
      if (im) {
      k.save(); k.clip();
      if (im.ok) { const [z, ax, ay] = crop(e.pic), iw = im.naturalWidth, ih = im.naturalHeight; k.imageSmoothingQuality = 'high'; k.drawImage(im, iw * (1 - 1 / z) * ax, ih * (1 - 1 / z) * ay, iw / z, ih / z, 0, 0, d.w, d.ih); }
      else { k.fillStyle = css(s.rgb, .16); k.fillRect(0, 0, d.w, d.ih); }
      k.font = `600 ${d.sf}px ${SANS}`; let dt = e.d; while (k.measureText(dt).width > d.w - 22 && dt.includes(comma[0])) dt = dt.slice(0, dt.lastIndexOf(comma[0])); dt = wrap(k, dt, d.w - 22, 1)[0]; const dw = k.measureText(dt).width;       // the date sits on the picture
      k.fillStyle = 'rgba(8,9,12,.82)'; k.beginPath(); k.roundRect(5, d.ih - d.sf - 12, dw + 12, d.sf + 7, 4); k.fill();
      k.textBaseline = 'alphabetic'; k.fillStyle = '#f3efe6'; k.fillText(dt, 11, d.ih - 9.5); k.restore(); }
      k.beginPath(); k.roundRect(.5, .5, d.w - 1, d.h - 1, 7); k.strokeStyle = 'rgba(255,244,220,.2)'; k.lineWidth = 1; k.stroke();
      k.textBaseline = 'alphabetic'; let y = d.ih + 5; const line = (ls, font, fill, lh) => { k.font = font; k.fillStyle = fill; for (const l of ls) k.fillText(l, d.p, y += lh); };
      k.font = `500 ${d.sf}px ${SANS}`; if (!im) line([wrap(k, e.d, d.w - d.p * 2, 1)[0]], `500 ${d.sf}px ${SANS}`, '#b9b2a4', d.sf + 4);
      line(d.src, `600 ${d.sf}px ${SANS}`, css(s.rgb.map(c => mix(c, 1, .4)), 1), d.sf + 2); y += 1;
      line(d.ls, `600 ${d.f}px ${SANS}`, '#f7f3ea', d.f + 2.5); y += 4;
      line(d.tx, `400 12.5px ${SANS}`, '#cfc8ba', 17);
      b = { c, w: d.w, h: d.h, tmp: 0 };
      bitmaps.set(key, b); if (bitmaps.size > 170) bitmaps.delete(bitmaps.keys().next().value);
      return b;
    }
    // Decide which moments get a card at this zoom, most important first.
    function layout() {
      relayout = false;
      const mini = far(), cell = 170, grid = new Map(), pad = mini ? 24 : 7, sheet = small && !panel.hidden, top = sheet ? 52 : small ? 98 : 58;
      stage.classList.toggle('sheet', sheet); if (sheet) sheetY = H - panel.offsetHeight;
      midT = sheet && st.sel ? (top + sheetY) / 2 + 44 - laneAt(S[E[st.sel].s], E[st.sel].x) * laneH : sheet && st.fol ? (top + sheetY) / 2 + 30 - (st.fol.t === 'strand' ? S[st.fol.k].lane : 0) * laneH : mid0;
      const bot = sheet ? sheetY - 4 : H - footH() - 26;
      const hit = (b) => { for (let c = Math.floor(b[0] / cell); c <= Math.floor(b[2] / cell); c++) for (const o of grid.get(c) || []) if (b[0] < o[2] + pad && b[2] > o[0] - pad && b[1] < o[3] + pad && b[3] > o[1] - pad) return true; return false; };
      const put = b => { for (let c = Math.floor(b[0] / cell); c <= Math.floor(b[2] / cell); c++) { if (!grid.has(c)) grid.set(c, []); grid.get(c).push(b); } };
      const z = st.tz, rows = st.fol ? 5 : mini ? 2 : 3, band = 15, wallX = shield ? D.wall * z : 1e9;
      if (!mini && !st.fol) for (const s of D.strands) if (s.tg && s.id !== '616') { const X = (s.a + s.split) * z, y = layY(s.lane); put([X, y - 17, X + 80, y]); }   // leave room for names
      for (const b of B) if (b.rel <= lim() && isTold(b.e)) { const X = b.x * z, y = layY(b.L), w = mini ? 13 : 20 + b.label.length * (cn ? 11 : 5.6), lf = X + w > wallX; put([X - (lf ? w : 13), y - 13, X + (lf ? 13 : w), y + 13]); }
      const maxI = st.fol ? 3 : z < 11 ? 1 : z < 26 ? 2 : 3;
      const list = EV.filter(isTold).sort((a, b) => (b.id === st.sel) - (a.id === st.sel) || (st.fol ? inFol(b) - inFol(a) : 0) || a.i - b.i || (a.o || 99) - (b.o || 99) || a.hue - b.hue);
      for (const e of EV) e.card = false; const used = {};
      { const keep = {}, on = z < 7 && !st.fol && !st.open && st.tm < .5;                       // far out, dots that would touch wait until there is room
        for (const e of list) { const l = keep[e.s] || (keep[e.s] = []), X = e.x * z; e.thin = on && e.i === 1 && l.some(q => Math.abs(q - X) < 11); if (e.i === 1 && !e.thin) l.push(X); } } if (st.open || (st.web && !st.fol && !st.sel && st.tm < .5)) return;
      for (const e of list) {
        if (st.fol && !inFol(e) && e.id !== st.sel) continue;
        if (e.i > maxI && e.id !== st.sel) continue;
        const d = dims(e, sheet && e.id === st.sel ? 3 : mini && e.id !== st.sel ? 1 : 0), X = e.x * z, L = laneAt(S[e.s], e.x), Y = layY(L), main = Math.abs(L) < .5, gap = main ? band + 12 : 16;
        if (e.pic && e.id !== st.sel && (used[e.pic] || []).some(q => Math.abs(q - X) < (st.fol ? 150 : 420))) continue;
        let best = null;
        for (let r = 0; r < rows && !best; r++) for (const sg of (e.n % 2 ? [1, -1] : [-1, 1])) {
          for (let dx of st.fol ? [0, .34, -.34, .8, -.8].map(q => q * d.w * (e.x > st.tx ? -1 : 1)) : [0, -d.w * .34, d.w * .34]) {
            dx = Math.max(dx, d.w / 2 - X - 4); if (X < wallX) dx = Math.min(dx, wallX - X - d.w / 2 - 4);
            if (side()) { const lo = st.tx * z - mid() + 8, hi = st.tx * z + mid() - 8; if (X > lo && X < hi) dx = clamp(dx, lo - X + d.w / 2, hi - X - d.w / 2); }
            const cy = Y + sg * (gap + d.h / 2 + r * (st.fol ? 64 : main ? 74 : 46)), b = [X + dx - d.w / 2, cy - d.h / 2, X + dx + d.w / 2, cy + d.h / 2];
            if (b[1] < top || b[3] > bot || (!main && b[1] < midT + (st.fol ? 12 : band) && b[3] > midT - (st.fol ? 12 : band)) || (e.id !== st.sel && hit(b))) continue;
            best = [dx, cy - Y]; put(b); break;
          }
          if (best) break;
        }
        if (best) { if (e.pic) (used[e.pic] = used[e.pic] || []).push(X); e.card = true; e.tox = best[0]; e.toy = best[1]; if (e.ca < .02) { e.ox = e.tox; e.oy = e.toy; } }
      }
    }

    /* ----------------------------------------------------------- overlay */
    const nodePos = e => { const s = S[e.s], L = laneAt(s, e.x); return at(e.x, L, e.f2 || tube(L)); };
    function label(t, x, y, c, a, size) {                                       // text on a dark plate, so lines never run through it
      g.font = `600 ${size}px ${SANS}`; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillStyle = `rgba(15,17,21,${.92 * a})`; g.beginPath(); g.roundRect(x - 5, y - size * .5 - 4, g.measureText(t).width + 10, size + 8, 4); g.fill();
      g.fillStyle = css(c, a); g.fillText(t, x, y + .5);
    }
    function cross(x, y, r, a) { g.strokeStyle = `rgba(15,17,21,${a})`; g.lineCap = 'round'; for (const [w, c] of [[r * 1.3 + 2.4, `rgba(15,17,21,${a})`], [r * .5, `rgba(236,130,108,${a})`]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); } g.lineCap = 'butt'; }
    function ring(x, y, r, c, a) { g.fillStyle = `rgba(15,17,21,${a})`; g.strokeStyle = css(c, a); g.lineWidth = Math.max(1.4, r * .42); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); }
    const GONE = { pruned: 1, destroyed: 1, erased: 1, averted: 1, incursion: 1 }, gone = f => GONE[f] || (f === 'collapse' && !shield);
    const SHORT = { pruned: 'Pruned', destroyed: 'Destroyed', erased: 'Erased', averted: 'Prevented', collapse: 'Not seen again', left: 'Left behind', unseen: 'Not seen again', void: 'Sent to the Void', fades: 'Left open' };

    // Trace a thread between two moments: along the strand, or across to another one.
    function trace(a, b, fn) {
      const sa = S[a.s], sb = S[b.s], n = clamp(Math.ceil(Math.abs(b.x - a.x) * (st.m > 0 ? 4 : st.z / 6)), 10, 160);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = mix(a.x, b.x, t);
        let L;
        if (sa === sb) L = laneAt(sa, x); else { const q = smooth(.12, .88, t); L = mix(laneAt(sa, Math.min(x, sa.b)), laneAt(sb, Math.max(x, sb.a)), q); }
        fn(at(x, L), t);
      }
    }
    function stroke(pts, c, w, a) {
      g.strokeStyle = css(c, a); g.lineWidth = w; g.beginPath(); let on = false;
      for (const p of pts) { if (st.m > .5 && p[2] < .5) { on = false; continue; } on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; }
      g.stroke();
    }
    const m0 = () => st.m > .5;
    function draw2D() {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      if (!gl) drawFlat();
      const cardBoxes = hits.filter(h => h.card).map(h => h.b);
      hits = []; const foot = footH(), m = ease(st.m), L2 = lim(), grow = st.grow < 1 ? mix(-2, D.end + 4, st.grow) : 1e9;
      const x0 = st.x - CX / st.z, x1 = st.x + (W - CX) / st.z;
      const oa = st.oa, far2 = st.z < 7, topBand = small && m < .5 ? (sheetK > .5 ? 64 : 108) : 0;
      const chapHits = [], eraBox = [], R0 = W - 2 * sh - 8;
      // Eras and years.
      if (m < 1) {
        ERAS.forEach(([t, ex], i) => {
          const a = mapX(ex), b = i + 1 < ERAS.length ? mapX(ERAS[i + 1][1]) : mapX(shield ? D.wall : D.end + 6); if (b < 0 || a > W) return;
          if (i % 2) { g.fillStyle = `rgba(255,255,255,${.022 * (1 - m)})`; g.fillRect(a, 54, b - a, H - foot - 54); }
          const cur_ = st.fol && st.fol.t === 'chap' && st.fol.k === CH[i].id, hv = st.hc === CH[i].id; g.font = `600 11px ${SANS}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const full_ = `${i + 1}  ${t}`, fw = g.measureText(full_).width, x = Math.max(a + 7, 8), tx = x + fw > Math.min(b, W) - 4 ? String(i + 1) : full_, w = g.measureText(tx).width; if (x + w > Math.min(b, W) - 2) return;
          if (cur_) { g.fillStyle = 'rgba(230,189,114,.07)'; g.fillRect(Math.max(a, 0), 54, Math.min(b, W) - Math.max(a, 0), H - foot - 54); }
          if (x + w > R0) return; eraBox.push([x - 4, H - foot - 37, x + w + 4, H - foot - 19]); g.fillStyle = cur_ || hv ? `rgba(240,205,140,${1 - m})` : `rgba(235,228,214,${.85 * (1 - m)})`; g.fillText(tx, x, H - foot - 28); if (m < .5) chapHits.push({ b: [x - 7, H - foot - 40, x + w + 7, H - foot - 18], ch: CH[i].id });
        });
        let last = -1e9; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 11px ${SANS}`;
        { const gone_ = D.ticks.filter(q => mapX(q[0]) < -2), p = gone_[gone_.length - 1], n = D.ticks[gone_.length];        // the year you are in stays at the left edge
          if (p) { const w = g.measureText(p[1]).width, nw = n ? g.measureText(n[1]).width : 0; if (!n || mapX(n[0]) - nw / 2 > w + 22) { g.fillStyle = `rgba(235,228,214,${.6 * (1 - m)})`; g.fillText(p[1], w / 2 + 8, H - foot - 11); last = w + 8; } } }
        for (const [x, t] of D.ticks) {
          const X = mapX(x); if (X < -2 || X > R0 - 4 || (shield && x > D.wall)) continue;
          const w = g.measureText(t).width, q = Math.max(X, w / 2 + 8); if (q - w / 2 < last + 14) continue; last = q + w / 2;
          g.fillStyle = `rgba(235,228,214,${.6 * (1 - m)})`; g.fillText(t, q, H - foot - 11);
        }
      }
      hits.push(...chapHits);
      // Where a reality splits off, and what becomes of it.
      const placed = cardBoxes.concat(eraBox), notes = [], size3 = p => m > .5 ? clamp(AHEAD * KX / Math.max(p[2], .3), .25, 2) : 1, fog = p => m > 0 ? mix(1, smooth(.4, 1.4, p[2]) * smooth(34, 14, p[2]), m) : 1;
      const clear = b => !placed.some(o => b[0] < o[2] + 4 && b[2] > o[0] - 4 && b[1] < o[3] && b[3] > o[1]);
      for (const s of D.strands) {
        if (s.glow < .2 || s.a > grow) continue; const a = s.glow;
        if (s.p) { const p = at(s.a, s.laneP); if (p[0] > -20 && p[0] < W + 20 && (m < .5 || p[2] > .5)) ring(p[0], p[1], (far2 ? 2.6 : 3.8) * size3(p), s.rgb, a * fog(p)); }
        if (s.big || s.seen[1] < s.b || s.b > grow) continue;
        const p = at(s.b, s.laneE); if (p[0] < -60 || p[0] > W + 20 || (m > .5 && p[2] < .5)) continue;
        const k = size3(p), f = a * fog(p); if (s.fate === 'restored' || s.fate === 'merged') { ring(p[0], p[1], (far2 ? 2.6 : 3.8) * k, s.rgb, f); continue; }
        if (gone(s.fate)) cross(p[0], p[1], (far2 ? 3 : 4.2) * k, f); else ring(p[0], p[1], (far2 ? 2 : 3) * k, s.rgb, f * .8);
        if (m < .5 && st.z > 15 && SHORT[s.fate]) { g.font = `500 11px ${SANS}`; const w = g.measureText(SHORT[s.fate]).width, b = [p[0] + 11, p[1] - 8, p[0] + 11 + w, p[1] + 8]; if (clear(b)) { placed.push(b); notes.push([SHORT[s.fate], b[0], p[1], f * (1 - m * 2)]); } }
      }
      if (m < .5 && isTold(E.snapback)) {                                       // the years when half of all life is gone
        const a = mapX(E.snap.x), b = mapX(E.snapback.x), y = mapY(0) + 17, tx = 'Half of all life is gone'; g.font = `500 11px ${SANS}`; const w = g.measureText(tx).width, lo = Math.max(a + 12, 10), hi = Math.min(b, W) - 10;
        if (hi - lo > w && lo < W) { const q = [lo, y - 8, lo + w, y + 8]; if (clear(q)) { placed.push(q); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = `rgba(200,193,180,${S['616'].glow * (1 - m * 2)})`; g.fillText(tx, lo, y); } }
      }
      // Links between titles: all of them, or those of the title being followed.
      { const want = st.tm < .5 && !st.open && (st.fol ? st.fol.t === 'src' : st.web) ? 1 : 0, d = want - st.wa; if (Math.abs(d) > .01) { st.wa += d * (reduce ? 1 : .14); dirty = true; } else st.wa = want;
        if (st.wa > .01 && m < .5) {
          const k = st.fol && st.fol.t === 'src' ? st.fol.k : null, by = new Map();
          for (const [a, b] of CROSS) {
            if ((k && a.src !== k && b.src !== k) || !isTold(a) || !isTold(b) || b.x > grow) continue; const pa = [mapX(a.x), mapY(laneAt(S[a.s], a.x))], pb = [mapX(b.x), mapY(laneAt(S[b.s], b.x))];
            if (Math.max(pa[0], pb[0]) < -20 || Math.min(pa[0], pb[0]) > W + 20) continue;
            const c = a.s === b.s ? (k && b.src === k ? '#cfc8ba' : k ? css(st.fol.c, 1) : '#cfc8ba') : S[b.s === '616' ? a.s : b.s].c; if (!by.has(c)) by.set(c, [new Path2D(), []]);
            const [q, l] = by.get(c), w = Math.abs(pb[0] - pa[0]), h = Math.min(8 + w * .3, H * .36) * (b.x < a.x ? -1 : 1); q.moveTo(pa[0], pa[1]); q.bezierCurveTo(mix(pa[0], pb[0], .15), pa[1] - h, mix(pa[0], pb[0], .85), pb[1] - h, pb[0], pb[1]); if (k) l.push(a.src === k ? pb : pa);
          }
          for (const [c, [q, l]] of [...by].sort((a, b) => (b[0] === '#cfc8ba') - (a[0] === '#cfc8ba'))) { const pale = !k && c === '#cfc8ba'; g.lineWidth = k ? 1.4 : pale ? 1 : 1.2; g.globalAlpha = st.wa * (k ? .55 : clamp(.2 + st.z * .012, .26, .5) * (pale ? .45 : 1)); g.strokeStyle = g.fillStyle = c; g.stroke(q); for (const p of l) { g.beginPath(); g.arc(p[0], p[1], 2.6, 0, TAU); g.fill(); } } g.globalAlpha = 1;
        } }
      // Groups of sub-branches: a stem and a disc with the number of worlds.
      for (const b of B) {
        const on = st.open === b.id, want = b.rel <= L2 && isTold(b.e) && b.x < grow ? (on ? 1 : st.fol ? 0 : st.open ? .14 : 1) : 0;
        b.a += (want - b.a) * (reduce ? 1 : .2); if (Math.abs(want - b.a) > .01) dirty = true; else b.a = want;
        if (b.a < .03 || (small && on)) continue; const p = nodePos(b.e), q = at(b.x, b.L); if ((m < .5 && (q[0] < -240 || p[0] > W + 40)) || (m > .5 && q[2] < .6)) continue;
        const a = b.a * fog(q), k = size3(q), R = (far2 ? 9 : 11) * k, dx = (q[0] - p[0]) * .5;
        g.strokeStyle = css(b.rgb, .75 * a); g.lineWidth = 1.5 * k; g.beginPath(); g.moveTo(p[0], p[1]); g.bezierCurveTo(p[0] + dx, p[1], q[0] - dx, q[1], q[0], q[1]); g.stroke();
        const hv = st.hg === b.id; g.fillStyle = `rgba(${on || hv ? '243,239,230' : '32,36,46'},${a})`; g.strokeStyle = css(b.rgb, a); g.lineWidth = 1.5; g.beginPath(); g.arc(q[0], q[1], R, 0, TAU); g.fill(); g.stroke();
        g.font = `700 ${(far2 ? 9.5 : 11) * Math.min(k, 1.6)}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = `rgba(${on || hv ? '15,17,21' : '243,239,230'},${a})`; g.fillText(b.rows.length, q[0], q[1] + .5);
        const box = [q[0] - R - 3, q[1] - R - 3, q[0] + R + 3, q[1] + R + 3]; placed.push(box); if (a > .3) hits.push({ b: box, g: b });
        if (m < .5 && !on && a > .3 && (!far2 || hv)) { g.font = `600 11px ${SANS}`; const w = g.measureText(b.label).width, lx = shield && q[0] + R + 11 + w > mapX(D.wall) ? q[0] - R - 7 - w : q[0] + R + 7, l = [lx, q[1] - 8, lx + w, q[1] + 8]; if (hv || clear(l)) { placed.push(l); label(b.label, l[0], q[1], [.86, .83, .77], a, 11); hits.push({ b: [l[0] - 4, l[1] - 4, l[2] + 4, l[3] + 4], g: b }); } }
      }
      for (const [t, x, y, a] of notes) label(t, x, y, [.78, .76, .71], a, 11);
      // Names of the realities.
      const mine = st.fol && st.fol.t !== 'strand' ? st.fol.on : null;
      for (const s of D.strands) {
        if (s.glow < .15 || s.b < x0 - 2 && m < .5 || (mine && m < .5 && !mine.has(s.id))) continue;
        let p, a = mine ? .9 : s.glow, b = null; const size = s.id === '616' ? 13 : 11.5, nm = s.id === '616' ? 'Earth-616, the main MCU' : s.short;
        g.font = `600 ${size}px ${SANS}`; const w = g.measureText(nm).width, box = p => [p[0] - 5, p[1] - 9, p[0] + w + 5, p[1] + 9];
        if (m < .5) {
          const on = Math.max(s.a + s.split * (s.p ? 1.02 : 0), s.seen[0], x0 + 14 / st.z), end = Math.min(s.b, s.seen[1], x1, s.id === '616' && shield ? D.wall : 1e9); if (on > Math.min(end, grow)) continue;
          a *= (1 - m * 2) * (st.grow < 1 ? smooth(on, on + 25, grow) : 1);
          const spot = k => { const x = on + k * 120 / st.z; return [mapX(x) + 4, mapY(laneAt(s, x)) - (s.id === '616' ? 17 : 14)]; }, fits = k => !k || on + (k * 120 + w) / st.z < end;
          if (s.fate === 'restored') { p = [mapX(s.b - s.close) - w / 2, mapY(s.lane) + 16]; if (clear(box(p))) b = box(p); }       // a short visit: named under its lowest point
          else for (const k of [s.at || 0, 0, 1, 2, 3, 4, 5, 6, 7, 8]) { if (!fits(k)) continue; p = spot(k); if (p[0] + w < R0 && clear(box(p))) { b = box(p); s.at = k; break; } }      // the first free stretch of its line
        } else {
          const on = clamp(st.x + 5 + (s.k % 5) * 1.4, s.a + s.split, Math.min(s.b, s.seen[1])); const q = at(on, laneAt(s, on)); if (q[2] < 2 || q[2] > 20 || s.id === '616') continue;
          a *= (m * 2 - 1) * smooth(20, 9, q[2]) * smooth(2, 3.5, q[2]);
          for (const x of [q[0] + 8, q[0] - 8 - w]) { p = [x, q[1] - 10]; if (clear(box(p))) { b = box(p); break; } }
        }
        if (a < .1 || !b || p[1] < topBand) continue;
        placed.push(b); label(nm, p[0], p[1], s.rgb.map(v => mix(v, 1, .25)), a, size); hits.push({ b: [b[0] - 4, b[1] - 4, b[2] + 4, b[3] + 4], s });
      }
      // Cause and effect of the selected moment.
      const sel = st.sel && E[st.sel], tale = taleOf(), num = tale ? tale.at : st.fol && st.fol.t === 'chap' ? CHI[st.fol.k].num : null, numC = tale ? tale.rgb : rgb('#e6bd72');
      if (sel && !tale && !(st.fol && st.fol.t === 'chap')) for (const [o, fwd] of (sel.to || []).map(i => [E[i], 1]).concat(sel.from.map(i => [E[i], 0]))) {
        if (!isTold(o)) continue; const a = nodePos(fwd ? sel : o), b = nodePos(fwd ? o : sel); if (st.m > .5 && (a[2] < .4 || b[2] < .4)) continue;
        const dx = Math.abs(b[0] - a[0]); if (m < .5 && o.s === sel.s && dx < 80) continue;      // the panel lists close ones
        const c = S[o.s].rgb, h = clamp(dx * .22, 10, 150) * (o.n % 2 ? 1 : -1);
        g.beginPath(); g.moveTo(a[0], a[1]); g.bezierCurveTo(mix(a[0], b[0], .25), a[1] + h, mix(a[0], b[0], .75), b[1] + h, b[0], b[1]);
        const lc = css(c.map(v => mix(v, 1, .3)), .75); g.setLineDash([5, 4]); g.strokeStyle = lc; g.lineWidth = 1.4; g.stroke(); g.setLineDash([]);
        if (dx > 60) { const an = Math.atan2(b[1] - (b[1] + h), b[0] - mix(a[0], b[0], .75)), q = [b[0] - 8 * Math.cos(an), b[1] - 8 * Math.sin(an)]; g.fillStyle = lc; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] - 8 * Math.cos(an - .45), q[1] - 8 * Math.sin(an - .45)); g.lineTo(q[0] - 8 * Math.cos(an + .45), q[1] - 8 * Math.sin(an + .45)); g.fill(); }   // points at the effect
      }
      // The thread being followed.
      if (st.fol) {
        const ev = EV.filter(e => isTold(e) && inFol(e) && e.x < grow), c = st.fol.c, all = [];
        if (st.fol.t === 'who') for (let i = 1; i < ev.length; i++) trace(ev[i - 1], ev[i], p => all.push(p)); else all.length = 0;
        if (tale) {                                                             // step to step: above the line forwards in time, below it when the story jumps back
          const l = tale.s.map(i => E[i]).filter(e => isTold(e) && e.x < grow), now_ = st.sel ? l.indexOf(sel) : l.length;
          for (let i = 1; i < l.length; i++) {
            const a = nodePos(l[i - 1]), b = nodePos(l[i]); if (st.m > .5 && (a[2] < .4 || b[2] < .4)) continue; const back = l[i].x < l[i - 1].x, h = clamp(Math.abs(b[0] - a[0]) * .26, 14, H * .3) * (back ? 1 : -1), done = i <= now_, next = i === now_ + 1;
            g.beginPath(); g.moveTo(a[0], a[1]); g.bezierCurveTo(mix(a[0], b[0], .2), a[1] + h, mix(a[0], b[0], .8), b[1] + h, b[0], b[1]);
            g.lineCap = 'round'; if (done) { g.strokeStyle = 'rgba(15,17,21,.9)'; g.lineWidth = 6; g.stroke(); } g.setLineDash(next ? [2, 6] : []); g.strokeStyle = css(c, done ? 1 : next ? .95 : .28); g.lineWidth = done || next ? 2.6 : 1.4; g.stroke(); g.setLineDash([]); g.lineCap = 'butt';
          }
        }
        if (all.length) { g.lineJoin = g.lineCap = 'round'; stroke(all, [.06, .067, .082], 7, .9); stroke(all, c, 3.2, 1); g.lineCap = 'butt'; }
      }
      // Moments, far ones first in the tunnel. Small ones wait until there is room.
      const zDot = small ? 7 : 10;
      const list = [];
      for (const e of EV) {
        const want = isTold(e) && e.x < grow && !(e.thin && !e.card && e.id !== st.sel && e.id !== st.hov) ? (st.open ? (E[B.find(b => b.id === st.open).at] === e ? 1 : .07) : inFol(e) ? (st.tm < .5 && !st.fol && e.id !== st.sel && e.i > 1 && st.tz < (e.i === 3 ? zDot * 2.4 : zDot) ? 0 : 1) : e.id === st.sel ? 1 : st.fol.t === 'chap' ? .28 : .16) : 0; e.a += (want - e.a) * (reduce ? 1 : .16); if (Math.abs(want - e.a) < .004) e.a = want; else dirty = true;
        if (e.a < .01) continue; const p = nodePos(e);
        if (m < .5 ? (p[0] < -160 || p[0] > W + 160) && e.id !== st.sel : p[2] < .25 || p[2] > 34) continue;
        list.push([e, p]);
      }
      if (m > 0) list.sort((a, b) => b[1][2] - a[1][2]);
      const later = [], nudge = {}, nums = [];
      if (num && m < .5 && !tale) {                                             // chapter numbers that would sit on each other move apart
        const put = []; for (const [e, p] of list.filter(([e]) => e.id in num).sort((a, b) => num[a[0].id] - num[b[0].id])) { let dy = 0; for (let i = 0; i < 15; i++) { dy = Math.ceil(i / 2) * 21 * (i % 2 ? -1 : 1); if (!put.some(o => Math.hypot(o[0] - p[0], o[1] - p[1] - dy) < 20)) break; } nudge[e.id] = dy; put.push([p[0], p[1] + dy]); }
      }
      const flyCard = e => {
        const t = tube(laneAt(S[e.s], e.x)), q = e.f3 ? fly(e.x, small ? [e.f3[0] * 1.15, e.f3[1] * .66] : e.f3) : fly(e.x, [t[0] + .2 + .2 * (e.n % 3 - 1), t[1] + (e.n % 2 ? 1 : -1) * (small ? .7 : 1.1)]);
        return [q, clamp(AHEAD * KX / Math.max(q[2], .3) * (e.i === 1 ? 1.12 : .86), .12, small ? 1.15 : 1.7)];
      };
      if (m > .5) {                                                             // nearest first: a card shows only where nothing covers it
        const full = [[small ? CX - 150 : 16, H - foot - 70, small ? CX + 150 : 340, H - foot]], near = st.sel ? AHEAD * KX * .95 : 1.1;
        for (let i = list.length - 1; i >= 0; i--) {
          const [e, p] = list[i]; e.fw = false; if (e.i > 2 && e.id !== st.sel) continue; const on = e.id === st.sel; if (!on && (p[2] > 24 || e.a < .3)) continue;
          const [q, k] = flyCard(e); if (!on && k < (small ? .45 : .5)) continue; const d = dims(e, 0), w = d.w * k / 2, h = d.h * k / 2, b = [q[0] - w, q[1] - h, q[0] + w, q[1] + h];
          if (!on && (q[2] < near || b[2] > W - side() - 4 || b[0] < 4 || b[1] < 54 || b[3] > H - foot - 4 || full.some(o => b[0] < o[2] + 5 && b[2] > o[0] - 5 && b[1] < o[3] + 5 && b[3] > o[1] - 5))) continue;
          e.fw = true; on ? full.unshift(b) : full.push(b);
        }
      }
      const card = (e, p, m, a, on, hv, pass) => {
        const s = S[e.s], v = on && small && sheetK > .5 && m < .5 ? 3 : m > .5 || on ? 0 : hv ? 2 : far() ? 1 : 0;
        const d = dims(e, v); let ox = e.ox, oy = e.oy, sc = 1, own = null, side2 = 0;
        if (v === 2 && m < .5 && !e.card) { const up = p[1] + d.h + 16 > H - foot - 24; if (up && p[1] - d.h - 16 < 58) { side2 = (p[0] < mid() ? 1 : -1) * (d.w / 2 + 18); } }
        if (v === 2 && e.card) { const o = dims(e, far() ? 1 : 0); own = [p[0] + ox - o.w / 2, p[1] + oy - o.h / 2, p[0] + ox + o.w / 2, p[1] + oy + o.h / 2]; oy = Math.sign(oy || 1) * Math.max(Math.abs(oy), d.h / 2 + 16); }
        if (!e.card && m < .5) { ox = 0; oy = (p[1] > H * .5 || sheetK > .5 ? -1 : 1) * (d.h / 2 + 18); }
        if (v === 2 && m < .5 && !side2) { if (p[1] + oy + d.h / 2 > H - foot - 24) oy = -(d.h / 2 + 16); else if (p[1] + oy - d.h / 2 < 58) oy = d.h / 2 + 16; if (p[1] + oy + d.h / 2 > H - foot - 24 || p[1] + oy - d.h / 2 < 58) side2 = (p[0] < mid() ? 1 : -1) * (d.w / 2 + 18); }
        if (side2) { ox = side2; oy = 0; }                                       // beside the dot when neither above nor below fits
        let cx = p[0] + ox, cy = p[1] + oy, ca2 = e.ca * a;
        if (m > 0) {
          const [q, ks] = flyCard(e);
          cx = mix(cx, q[0], m); cy = mix(cy, q[1], m); sc = mix(1, ks, m); ca2 *= mix(1, smooth(.9, 2, q[2]) * (on ? 1 : smooth(10.5, 8, q[2])), m);
        }
        if (ca2 < .02) return;
        if (m < .5 && (hv || on)) { cx = clamp(cx, d.w / 2 + 6, Math.max(W - 2 * sh, d.w + 12) - d.w / 2 - 6); cy = clamp(cy, d.h / 2 + (sheetK > .5 ? 52 : 58), (sheetK > .5 ? sheetY : H - foot - 20) - d.h / 2 - 4); }
        const bm = bitmap(e, v), w = d.w * sc, h = d.h * sc;
        if (pass !== 2) { g.globalAlpha = ca2 * .6; g.strokeStyle = css(s.rgb, 1); g.lineWidth = 1; g.beginPath(); g.moveTo(p[0], p[1]);
        g.lineTo(clamp(p[0], cx - w / 2 + 6, cx + w / 2 - 6), clamp(p[1], cy - h / 2, cy + h / 2)); g.stroke(); g.globalAlpha = 1; }
        if (pass === 1) return;
        g.globalAlpha = ca2; g.drawImage(bm.c, cx - w / 2, cy - h / 2, w, h);
        if (on || hv) { g.strokeStyle = on ? '#fff' : css(s.rgb, 1); g.lineWidth = 1.6; g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, 7 * sc); g.stroke(); }
        g.globalAlpha = 1; if (ca2 > .3 && (v !== 2 || own)) hits.push({ b: own || [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], e, card: 1 });
      };
      for (const [e, p] of list) {
        const s = S[e.s], on = e.id === st.sel, hv = e.id === st.hov, k = m > 0 ? mix(1, clamp(AHEAD * KX / Math.max(p[2], .3), .2, 2.2), m) : 1;
        const r = (e.i === 1 ? 5 : e.i === 2 ? 3.7 : 2.7) * (m < .5 && !st.fol ? mix(.7, 1, smooth(3, 16, st.z)) : 1) * k * (on || hv ? 1.4 : 1), a = e.a * fog(p);
        g.fillStyle = `rgba(15,17,21,${a})`; g.beginPath(); g.arc(p[0], p[1], r + 1.6, 0, TAU); g.fill();
        g.fillStyle = css(s.rgb.map(v => mix(v, 1, on ? .95 : .5)), a); g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill();
        if (on) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1.6; g.beginPath(); g.arc(p[0], p[1], r + 4.5, 0, TAU); g.stroke(); }
        if (num && e.id in num && (!tale || st.tz > 6 || on || hv)) nums.push(() => {  // its number in the storyline, on top of every dot
          const q = 9 * Math.min(k, 1.5), n = num[e.id] + 1, dy = nudge[e.id] || 0, y = p[1] + dy; if (dy) { g.strokeStyle = css(numC, a * .7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], y); g.stroke(); hits.push({ b: [p[0] - 10, y - 10, p[0] + 10, y + 10], e }); } g.fillStyle = css(numC, a); g.strokeStyle = `rgba(15,17,21,${a})`; g.lineWidth = 2; g.beginPath(); g.arc(p[0], y, q, 0, TAU); g.fill(); g.stroke();
          g.fillStyle = `rgba(15,17,21,${a})`; g.font = `700 ${(n > 9 ? 9.5 : 10.5) * Math.min(k, 1.5)}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, p[0], y + .5); if (on) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1.8; g.beginPath(); g.arc(p[0], y, q + 3.5, 0, TAU); g.stroke(); }
        });
        if (a > .3) hits.push({ b: [p[0] - 11, p[1] - 11, p[0] + 11, p[1] + 11], e });
        // Its card.
        const ca = st.open ? 0 : m < .5 ? (e.card || hv || on ? 1 : 0) : (e.fw || on || hv ? 1 : 0);
        e.ca += (ca - e.ca) * (reduce ? 1 : .2); if (Math.abs(ca - e.ca) < .01) e.ca = ca; else dirty = true;
        if (e.tox != null) { e.ox += (e.tox - e.ox) * (reduce ? 1 : .2); e.oy += (e.toy - e.oy) * (reduce ? 1 : .2); if (Math.abs(e.tox - e.ox) + Math.abs(e.toy - e.oy) > .3) dirty = true; }
        if (e.ca < .02) continue;
        if (m < .5 || on) later.push([e, p, m, a, on, hv]); else card(e, p, m, a, on, hv);
      }
      nums.forEach(f => f()); later.sort((x, y) => (x[5] || x[4]) - (y[5] || y[4])); for (const pass of [1, 2]) later.forEach(q => card(...q, pass));
      fan(oa);
      // The wall in front of Doomsday.
      const guard = shield && st.told >= PRE; let show = false;
      if (guard) {
        const plain = (x, y, w, h) => { g.fillStyle = '#0b0c0f'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(255,255,255,.045)'; g.lineWidth = 1; g.beginPath(); for (let i = x - h; i < x + w; i += 13) { g.moveTo(i, y + h); g.lineTo(i + h, y); } g.stroke(); };
        if (m < .5) {
          const X = mapX(D.wall), v = W - side() - X; show = v > 118 && sheetK < .5; wall.style.width = clamp(v - 24, 98, 196) + 'px'; wall.classList.toggle('slim', v < 200);
          if (X < W) { g.save(); g.globalAlpha = 1 - m * 2; g.beginPath(); g.rect(X, 54, W - X, H - foot - 54); g.clip(); plain(X, 54, W - X, H - foot - 54); g.fillStyle = 'rgba(243,239,230,.5)'; g.fillRect(X, 54, 1.5, H - foot - 54); g.restore(); }
          wall.style.left = X + Math.min(v / 2, 190) + 'px'; wall.style.top = midY + 'px';
        } else {
          const p = fly(D.wall, [0, 0]);
          if (p[2] > .2 && p[2] < 26) { const R = cam.foc * 3.4 / p[2], a = smooth(26, 8, p[2]); g.save(); g.globalAlpha = a * m; g.beginPath(); g.arc(p[0], p[1], R, 0, TAU); g.clip(); plain(0, 0, W, H); g.restore(); g.globalAlpha = 1; }
          show = p[2] < 8 && sheetK < .5; wall.style.left = CX + 'px'; wall.style.width = ''; wall.classList.remove('slim'); wall.style.top = cam.midY + 'px';
        }
      }
      if (wall.hidden === show) wall.hidden = !show;
      if (show) { const o = m < .5 ? 1 - m * 2 : m * 2 - 1; wall.style.opacity = o; wall.style.pointerEvents = o < .5 ? 'none' : ''; }
      // Where you are.
      if (m > .02) { let c = null; for (const e of EV) if (e.s === '616' && isTold(e) && (!c || Math.abs(e.x - st.x) < Math.abs(c.x - st.x))) c = e; if (c && now.textContent !== c.d) now.textContent = c.d; }
      now.style.opacity = m * (1 - sheetK); now.style.left = small ? CX + 'px' : ''; now.style.maxWidth = W - side() - 40 + 'px';
      if (m < .5 && sh > .5) { g.fillStyle = '#0f1115'; g.fillRect(W - 2 * sh, 54, 2 * sh, H - foot - 54); }       // nothing shows round the edges of the panel
      if (m < .5) for (const [q, off] of [[zoomB[0], st.tz >= 149.9], [zoomB[1], st.tz <= zmin() * 1.001]]) if (q.disabled !== off) q.disabled = off;
      minimap(x0, x1);
    }

    // An open group: its worlds fan out from the disc, named, with the way each one ends.
    function fan(oa) {
      const b = D.groups.find(b => b.id === (st.open || st.was)); if (!b || oa < .01) return;
      const P = at(b.x, b.L), edge = Math.min(W - side() - 16, shield ? (W - side()) / 2 + (D.wall - st.tx) * st.tz - 8 : 1e9), n = b.rows.length, top = small ? 108 : 74, bot = (sheetK > .5 ? sheetY : H - footH() - 44) - 12, tip = [];
      if (small) { const R = Math.min((bot - 60) / 2, W / 2) - 22, cy = (60 + bot) / 2; if (shield) P[0] = Math.min(P[0], mapX(D.wall) - W / 2); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * TAU, q = i % 2 && n > 14 ? .72 : 1; tip.push([P[0] + Math.cos(a) * R * q, cy + Math.sin(a) * R * q, 0]); } P[1] = cy; }
      else {
        const CWD = 232, px = (W - side()) / 2 + (b.x - st.tx) * st.tz, right = Math.floor((edge - px - 80) / CWD), left = Math.floor((px - 16 - 80) / CWD), order = []; for (let i = 0; i < 4; i++) { if (i < right) order.push(i + 1); if (i < left) order.push(-i - 1); } if (!order.length) order.push(px + 80 + CWD > edge && px > (W - side()) / 2 ? -1 : 1);
        const cols = Math.min(Math.max(1, Math.ceil(n / Math.floor((bot - top) / 25))), order.length), per = Math.ceil(n / cols), gap = Math.min(32, (bot - top) / per);
        for (let i = 0; i < n; i++) { const c = order[i / per | 0], k = Math.min(per, n - (i / per | 0) * per); tip.push([P[0] + Math.sign(c) * (86 + (Math.abs(c) - 1) * CWD), (top + bot) / 2 + (i % per - (k - 1) / 2) * gap, Math.sign(c)]); }
      }
      if (small) g.globalAlpha = 1;
      const pos = b.rows.map((w, i) => { const t = reduce ? oa : ease(clamp(oa * 1.5 - i / n * .5, 0, 1)); return [mix(P[0], tip[i][0], t), mix(P[1], tip[i][1], t), t]; });
      b.rows.forEach((w, i) => { const [x, y, t] = pos[i], hot = st.hw === i, dx = (x - P[0]) * .55; g.strokeStyle = css(hot ? [1, 1, 1] : b.rgb, (hot ? 1 : .6) * t); g.lineWidth = hot ? 2.2 : 1.5; g.beginPath(); g.moveTo(P[0], P[1]); small ? g.lineTo(x, y) : g.bezierCurveTo(P[0] + dx, P[1], x - dx, y, x, y); g.stroke(); });
      g.textBaseline = 'middle';
      b.rows.forEach((w, i) => {
        const [x, y, t] = pos[i], sg = tip[i][2], hot = st.hw === i; let box = [x - 10, y - 11, x + 10, y + 11];
        if (sg) { g.font = `600 12.5px ${SANS}`; const nm = wrap(g, w[0], 196, 1)[0], tw = g.measureText(nm).width, tx = sg > 0 ? x + 12 : x - 12 - tw; g.fillStyle = `rgba(15,17,21,${.94 * t})`; g.beginPath(); g.roundRect(tx - 4, y - 10, tw + 8, 20, 4); g.fill(); g.textAlign = 'left'; g.fillStyle = `rgba(${hot ? '255,255,255' : '226,220,208'},${t})`; g.fillText(nm, tx, y + .5); box = [Math.min(x - 9, tx - 5), y - 11, Math.max(x + 9, tx + tw + 5), y + 11]; }
        GONE[w[2]] ? cross(x, y, 3.6, t) : ring(x, y, 3.6, hot ? [1, 1, 1] : b.rgb, t);
        if (st.open && t > .8) hits.push({ b: box, g: b, w: i });
      });
      if (small && st.hw == null) { const t = n === 1 ? b.rows[0][0] : 'Tap a branch to see its name'; g.font = `600 12px ${SANS}`; label(t, (W - g.measureText(t).width) / 2, 64, [.78, .76, .71], oa, 12); }
      if (small && st.hw != null && b.rows[st.hw]) { g.font = `600 13px ${SANS}`; const nm = wrap(g, b.rows[st.hw][0], W - 60, 1)[0]; label(nm, (W - g.measureText(nm).width) / 2, 64, [1, 1, 1], oa, 13); }
      g.fillStyle = `rgba(243,239,230,${oa})`; g.beginPath(); g.arc(P[0], P[1], 13, 0, TAU); g.fill(); g.fillStyle = '#0f1115'; g.font = `700 12px ${SANS}`; g.textAlign = 'center'; g.fillText(n, P[0], P[1] + .5);
    }

    /* ----------------------------------------------------------- minimap */
    const ERAS = D.eras;
    let mst = null;
    function miniStatic() {
      const w = mini.clientWidth, h = mini.clientHeight, c = document.createElement('canvas'), k = c.getContext('2d'); c.width = w * dpr; c.height = h * dpr; k.scale(dpr, dpr);
      const X = x => 6 + x / (D.end + 2) * (w - 12), mid = h * .6, lh = (h - 18) / 22;
      ERAS.forEach(([t, ex], i) => { const a = X(ex), b = i + 1 < ERAS.length ? X(ERAS[i + 1][1]) : w - 6; k.fillStyle = i % 2 ? 'rgba(255,255,255,.028)' : 'rgba(255,255,255,.06)'; k.fillRect(a, 0, b - a, h); k.font = `500 10px ${SANS}`; k.fillStyle = 'rgba(235,228,214,.62)'; if (k.measureText(t).width < b - a - 6) k.fillText(t, a + 4, 10); });
      D.strands.forEach(s => { const hi = Math.min(s.b, s.tx[1]), lo = Math.max(s.a, s.tx[0]); if (hi <= lo) return; k.strokeStyle = css(s.rgb, s.id === '616' ? 1 : .6); k.lineWidth = s.big ? 2.2 : 1; k.beginPath(); for (let x = lo, f = 1; x <= hi; x += .5, f = 0) { const y = mid + laneAt(s, x) * lh; f ? k.moveTo(X(x), y) : k.lineTo(X(x), y); } k.stroke(); });
      mst = { c, X, w, h };
    }
    function minimap(x0, x1) {
      if (!mini.width || !mini.height) return;                                  // hidden on low screens
      if (!mst) miniStatic(); const { c, X, w, h } = mst;
      mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, mini.width, mini.height); mg.drawImage(c, 0, 0); mg.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (st.fol) { mg.fillStyle = '#fff'; for (const e of EV) if (isTold(e) && inFol(e)) { mg.beginPath(); mg.arc(X(e.x), h * .6 + laneAt(S[e.s], e.x) * (h - 18) / 22, 1.8, 0, TAU); mg.fill(); } }
      const m = ease(st.m), a = X(mix(Math.max(x0, 0), st.x - 1.5, m)), b = X(mix(Math.min(x1, D.end + 1), st.x + 8, m));
      mg.fillStyle = 'rgba(255,207,122,.13)'; mg.strokeStyle = 'rgba(255,207,122,.95)'; mg.lineWidth = 1.5; mg.beginPath(); mg.roundRect(a, 1, Math.max(b - a, 5), h - 2, 4); mg.fill(); mg.stroke();
    }

    /* ------------------------------------------------------------ frame */
    const footH = () => foot0;
    let foot0 = 90;
    function seenTargets() {
      const L = lim();
      for (const s of D.strands) {
        const t = s.ev.filter(e => e.rel <= L); if (!t.length) { s.tx = [s.a, s.a]; s.tg = 0; continue; }
        const all = t.length === s.ev.length, hi = all && (s.id !== '616' || L >= srcIdx.dd) ? s.b + 1 : Math.max(...t.map(e => e.x)) + 1;
        s.tx = [s.p ? s.a - .01 : all ? s.a - .01 : Math.min(...t.map(e => e.x)) - 1.2, hi]; s.tg = 1;
        if (s.seen[0] === s.seen[1]) s.seen = [s.tx[0], s.tx[0] + .01];
      }
      mst = null;
    }
    function tick(now_) {
      raf = 0; if (!vis) return;
      const dt = Math.min(Math.max(now_ - t0, 0) / 1000, .05); t0 = now_; T += dt;      // a frame can be stamped earlier than the press that asked for it
      const k = reduce ? 1 : 1 - Math.exp(-dt * 7), ap = (o, a, b, e) => { const d = o[b] - o[a]; if (Math.abs(d) > e) { o[a] += d * k; dirty = true; } else o[a] = o[b]; };
      if (!st.open) st.tx = clamp(st.tx, minX(), maxX()); ap(st, 'x', 'tx', .002); ap(st, 'z', 'tz', .002);
      if (st.m !== st.tm) { const s = reduce ? 1 : dt / 1.25; st.m = st.tm > st.m ? Math.min(st.m + s, st.tm) : Math.max(st.m - s, st.tm); dirty = true; if (st.m === st.tm) bitmaps.clear(); }
      if (st.grow < 1) { st.grow = Math.min(1, st.grow + dt / 2.6); dirty = true; }
      for (const s of D.strands) {
        const q = st.open ? .1 : st.fol && st.fol.t === 'strand' ? (st.fol.k !== s.id ? .16 : 1) : st.fol ? (st.fol.t === 'chap' ? (s.big ? .8 : st.fol.on && st.fol.on.has(s.id) ? .7 : .3) : .24) : 1, w = s.tg * q; s.glow += (w - s.glow) * (reduce ? 1 : .16); if (Math.abs(w - s.glow) > .004) dirty = true; else s.glow = w;
        for (const i of [0, 1]) { const d = s.tx[i] - s.seen[i]; if (Math.abs(d) > .01) { s.seen[i] += d * (reduce ? 1 : .09); dirty = true; } else s.seen[i] = s.tx[i]; }
      }
      { const d = side() / 2 - sh; if (Math.abs(d) > .5) { sh += d * k; dirty = true; } else sh = side() / 2; CX = W / 2 - sh; }
      { const w = st.open ? 1 : 0, d = w - st.oa; if (Math.abs(d) > .004) { st.oa += d * (reduce ? 1 : 1 - Math.exp(-dt * 5)); dirty = true; } else st.oa = w; if (!w && !st.oa) st.was = null; }
      if (relayout) { layout(); dirty = true; }
      if (Math.abs(midT - midY) > .4) { midY += (midT - midY) * k; dirty = true; } else midY = midT; { const q = small && !panel.hidden ? 1 : 0; if (Math.abs(q - sheetK) > .01) { sheetK += (q - sheetK) * k; dirty = true; } else sheetK = q; }
      { const a = cam.off[0], b = cam.off[1]; aim(); if (st.m > 0 && Math.abs(a - cam.off[0]) + Math.abs(b - cam.off[1]) > .0005) dirty = true; }
      const moving = dirty; if (dirty) { dirty = false; if (gl) drawGL(); draw2D(); }
      if (st.play && now_ > st.play) advance();
      if (moving || dirty || st.play) raf = requestAnimationFrame(tick);
    }
    let raf = 0; const kick = () => { dirty = true; if (!raf && vis) { t0 = performance.now(); raf = requestAnimationFrame(tick); } };

    function size() {
      const was = W > 1 && !small && st.tm < .5 && !st.sel && !st.fol && !st.open && panel.hidden && Math.abs(st.tz - fitZ()) < .02;      // the whole map was showing
      W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); const wasSmall = small; small = W <= 660;
      for (const c of [cgl, c2]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      mini.width = mini.clientWidth * dpr; mini.height = mini.clientHeight * dpr; foot0 = $('.mt-foot').offsetHeight; stage.style.setProperty('--foot', foot0 + 'px');
      const top = small ? 96 : 64, bot = foot0 + 30; laneH = (H - top - bot) / 20.4; midY = mid0 = midT = top + laneH * 10.6;
      if (was && small === wasSmall) { st.tz = st.z = fitZ(); st.tx = st.x = fitX(); }
      if (W > 1 && stage.classList.contains('read') && !st.fol && !st.sel) { st.tz = st.z = zmin(); st.tx = st.x = small ? E.snap.x : (shield ? D.wall : D.end) / 2; }
      st.tz = clamp(st.tz, zmin(), 150); bitmaps.clear(); mst = null; relayout = true; kick();
    }
    const room = () => W < 900 ? 170 : 236;                                     // what the wall keeps at the right of the whole map
    const zmin = () => small ? 2.6 : Math.min((W - side() - 50) / (D.end + 4), (W - side() - (side() ? 60 : room())) / D.wall);

    /* ------------------------------------------------------------- moves */
    const side = () => panel.hidden || small ? 0 : stage.classList.contains('read') ? Math.min(492, Math.max(392, Math.round(W * .37))) : 392;
    function goto(x, z) { st.tx = x; if (z) { st.tz = clamp(z, zmin(), 150); } relayout = true; kick(); }
    function zoom(f, px) {
      if (st.tm > .5) { st.tx += Math.log2(f) * 4; kick(); return; }
      px = px == null ? CX : px; const w = st.tx + (px - CX) / st.tz; st.tz = clamp(st.tz * f, zmin(), 150); st.tx = w - (px - CX) / st.tz; relayout = true; kick();
    }
    const fitZ = () => shield && !small ? (W - room()) / D.wall : zmin(), fitX = () => shield && !small ? W / 2 / fitZ() - 18 / fitZ() : D.end / 2;
    function fit() { st.tz = fitZ(); st.tx = small ? E.snap.x : fitX(); relayout = true; kick(); }
    function view(m) { st.tm = m; stage.querySelectorAll('.mt-seg button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.m === m))); stage.classList.toggle('fly', !!m); $('.mt-zoom').style.visibility = m ? 'hidden' : ''; if (m && st.sel) st.tx = E[st.sel].x; else if (m && st.z < 12) st.tx = E.cave.x; if (!m) { st.tz = Math.max(st.tz, small ? 12 : 16); relayout = true; } kick(); }
    const queue = () => { if (st.fol && st.fol.t === 'chap') return CHI[st.fol.k].ev.map(i => E[i]).filter(isTold); const q = EV.filter(e => isTold(e) && (st.fol ? inFol(e) : st.play ? e.i === 1 : true)); const u = taleOf(); return u ? shown(u).map(i => E[i]) : st.fol && st.fol.t === 'src' ? q.sort((a, b) => a.k - b.k) : q; };
    function step(d) {
      const q = queue(); if (!q.length) return; const cur = st.sel ? E[st.sel] : null;
      let i = cur ? q.indexOf(cur) : st.fol || (st.tm < .5 && st.z < 14) ? 0 : q.findIndex(e => e.x >= st.x); if (i < 0) i = cur ? q.findIndex(e => e.n >= cur.n) : q.length; if (i < 0) i = q.length;
      i = cur ? (d > 0 ? (q[i] === cur ? i + 1 : i) : i - 1) : i; if (i < 0 || i >= q.length) { play(false); return; }
      select(q[i].id);
    }
    const advance = () => { st.play = performance.now() + (small ? 4600 : 4200); step(1); };
    function play(on) { st.play = on ? performance.now() : 0; playB.innerHTML = svg(on ? 'pause' : 'play'); playB.setAttribute('aria-label', on ? 'Pause' : 'Play the story'); if (on && st.tm < .5 && st.tz < 14) st.tz = small ? 14 : 22; relayout = true; kick(); }

    function select(id, stay) {
      const e = id && E[id]; if (e && !isTold(e)) return;
      shutGroup(); st.sel = e ? id : null; relayout = true; if (!e) { ret = 0; panel.hidden = true; stage.classList.remove('read'); goText(); kick(); return; }
      paint(e); const u = taleOf();
      if (u && id in u.at && !stay && st.tm < .5) {                              // show the step before it too, if it is anywhere near
        const i = u.at[id], p = i ? E[u.s[i - 1]] : null, dx = p ? Math.abs(p.x - e.x) : 0, free = W - side(), z = dx ? clamp(free * .36 / dx, small ? 11 : 13, small ? 22 : 30) : small ? 14 : 20; goto(p && dx * z < free * .8 ? (p.x + e.x) / 2 : e.x, z);
      } else if (!stay) goto(e.x, st.tm < .5 && st.tz < 13 ? (small ? 14 : 20) : 0); kick();
    }
    const KINDS = { film: 'Film', series: 'Series', animation: 'Animation', short: 'Short', special: 'Special' };
    const when = k => new Date(D.sources[k][1] + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const pic = (p, big, lazy) => !p ? '' : `<img src="${frame(p, big && D.frames[p] && D.frames[p][1])}" alt="" referrerpolicy="no-referrer"${lazy ? ' loading="lazy"' : ''} style="${(([z, x, y]) => `--z:${z};transform-origin:${x * 100}% ${y * 100}%`)(crop(p))}">`;
    const watch = p => { if (!p) return ''; const v = p.split('/')[0]; return `<div class="mt-pic"><button type="button" data-watch="${v}" aria-label="Watch ${esc(D.videos[v][0])}">${pic(p, 1)}<span>${svg('play')}Watch</span></button></div>`; };
    const credit = p => { if (!p) return ''; const v = p.split('/')[0]; return `<p class="mt-cr">Picture: <a href="https://www.youtube.com/watch?v=${v}" rel="noopener" target="_blank">${esc(D.videos[v][0])}</a>, ${esc(D.videos[v][1])}</p>`; };
    const row = (o, src) => `<li><button type="button" data-e="${o.id}"${o.pic ? '' : ' class="np"'}>${o.pic ? `<span class="mt-th">${pic(o.pic, 0, 1)}</span>` : ''}<span><b>${esc(o.title)}</b><em>${src ? esc(name(o)) + comma : ''}${esc(o.d)}</em></span></button></li>`;
    const bar = (t, nav) => `<div class="mt-bar">${nav ? `<button type="button" class="mt-b" data-step="-1" aria-label="Previous moment">${svg('l')}</button><button type="button" class="mt-b" data-step="1" aria-label="Next moment">${svg('r')}</button>` : ''}<span>${t}</span><button type="button" class="mt-b" data-close aria-label="Close">${svg('x')}</button></div>`;
    let ret = 0;                                                                  // 1 while a page is open that was reached from the story
    let again = null, texts = 0, asked = 0;                                       // what the open panel shows, and whether the texts are in or on their way
    const show = (html, read) => { fetchWords(); if (read) ret = 0; else if (stage.classList.contains('read')) ret = 1; stage.classList.toggle('read', !!read); panel.setAttribute('aria-live', read ? 'off' : 'polite');
      const f = document.activeElement, had = panel.contains(f) && (f.classList.contains('mt-next') ? '.mt-next' : f.dataset.step ? `[data-step="${f.dataset.step}"]` : f.dataset.cstep ? `[data-cstep="${f.dataset.cstep}"]` : read ? '.mt-book' : 'stage'); panel.innerHTML = html;       // keep the keyboard where it was
      { const h = panel.querySelector('h3'); if (h) h.setAttribute('aria-level', '2'); }
      if (ret) { const t = panel.querySelector('.mt-bar > span'), c = CHI[mem.k]; if (t) t.outerHTML = `<span><button type="button" class="mt-back" data-back>${svg('l')}Back to ${c ? 'chapter ' + c.n : 'the story'}</button></span>`; }
      if (had) ((had !== 'stage' && panel.querySelector(had)) || stage).focus({ preventScroll: true });
      panel.hidden = false; panel.querySelector('.mt-scroll').scrollTop = 0; goText(); };
    // The reader's place: the chapter, how far into it, and the phrase that was pressed last.
    const mem = { k: null, y: 0, q: '' }; try { mem.k = localStorage.getItem('mt-chapter') || null; } catch (e) { /* private mode */ } if (mem.k && !CHI[mem.k]) mem.k = null;
    const spot = () => { const q = panel.querySelector('.mt-book'), k = st.fol && st.fol.t === 'chap' ? st.fol.k : ''; if (!q || !k) return ''; mem.y = q.scrollTop - q.querySelector(`[data-c="${k}"]`).offsetTop; if (k !== mem.k) { mem.k = k; mem.q = ''; try { localStorage.setItem('mt-chapter', k); } catch (e) { /* private mode */ } } return k; };
    const saved = () => mem.k && chaps().includes(CHI[mem.k]) ? CHI[mem.k] : null;
    function goText() { const b = $('.mt-go'), c = saved(), t = stage.classList.contains('read') && st.fol ? 'Chapters' : c ? `Continue chapter ${c.n}` : 'Read the story'; if (b.textContent !== t) b.textContent = t; }
    const RKIND = { pruned: 'Pruned by the TVA', destroyed: 'Destroyed', incursion: 'Lost in an incursion', erased: 'Erased by time travel', averted: 'Prevented', void: 'Sent to the Void', tva: 'Watched by the TVA', once: 'Seen once', open: 'Still standing', inside: 'Inside a vision', reborn: 'Restored' };
    const fateOf = s => shield && (s.fate === 'merged' || s.ev.some(e => e.sp) || s.end > D.wall) && !['unseen', 'void', 'left', 'pruned'].includes(s.fate) ? 'open' : s.fate;
    const told2 = e => [...EV].filter(o => o.src === e.src && isTold(o)).sort((a, b) => a.k - b.k);
    const groupRow = b => `<li><button type="button" class="np gr" data-g="${b.id}"><i>${b.rows.length}</i><span><b>${esc(b.label)}</b><em>${b.rows.length} ${b.rows.length === 1 ? 'world' : 'worlds'} in ${esc(D.sources[b.src][0])}</em></span></button></li>`;
    const groupsOf = f => { const l = B.filter(b => b.rel <= lim() && isTold(b.e) && f(b)); return l.length ? `<h4>Branches seen here</h4><ul>${l.map(groupRow).join('')}</ul>` : ''; };
    const head = (p, from) => `<div class="mt-head${p ? '' : ' np'}">${watch(p)}<p class="mt-from">${from}</p></div>`;
    const realBtn = s => `<button type="button" class="mt-real" data-strand="${s.id}" style="--c:${s.c}">${esc(s.short)}</button>`;
    function paint(e) {
      again = () => paint(e);
      const s = S[e.s], f = D.sources[e.src], link = (ids, t) => { const l = ids.map(i => E[i]).filter(isTold); const far = l.filter(o => o.src !== e.src), all = far.concat(l.filter(o => o.src === e.src)), n = all.length > 7 ? 5 : 7; return l.length ? `<h4>${t}</h4><ul>${all.slice(0, n).map(o => row(o, 1)).join('')}</ul>${all.length > n ? `<details class="mt-more"><summary>${all.length - n} more</summary><ul>${all.slice(n).map(o => row(o, 1)).join('')}</ul></details>` : ''}` : ''; };
      const story = told2(e), nx = story[story.indexOf(e) + 1], u = taleOf(), ui = u && e.id in u.at ? u.at[e.id] : -1, us = ui < 0 ? [] : shown(u), un = us[ui + 1], more = (inTales[e.id] || []).filter(q => q !== u);
      const cb = st.fol && st.fol.t === 'chap', top_ = cb ? bar('') : bar(st.fol ? (ui < 0 ? '' : `Step ${ui + 1} of ${us.length}, `) + esc(st.fol.n) : '', 1);
      show(top_ + `<div class="mt-scroll">${ui < 0 ? '' : `<p class="mt-why" style="--c:${u.c}">${esc(u.why[ui] || WAIT)}</p>`}${head(e.pic, `<button type="button" data-src="${e.src}">${esc(f[0])}</button><span>${KINDS[f[2]]}, ${f[1].slice(0, 4)}</span>`)}
        <h3>${esc(e.title)}</h3>
        <p class="mt-when"><span>${esc(e.d)}</span>${realBtn(s)}</p>
        <p>${esc(e.text)}</p>
        ${e.who.length ? `<div class="mt-who">${e.who.map(w => `<button type="button" data-who="${w}">${esc(P[w][0])}</button>`).join('')}</div>` : ''}
        ${nx ? `<h4>Next in ${esc(f[0])}</h4><ul>${row(nx)}</ul>` : ''}${link(e.from.filter(i => S[E[i].s] && i !== e.id), 'Because of')}${link((e.to || []).filter(i => !nx || i !== nx.id), 'Also leads to')}${groupsOf(b => b.at === e.id)}${more.length ? `<h4>Part of ${more.length === 1 ? 'this storyline' : 'these storylines'}</h4><p class="mt-when">${more.map(taleBtn).join('')}</p>` : ''}${credit(e.pic)}</div>${ui < 0 ? '' : un ? `<button type="button" class="mt-next" data-step="1" style="--c:${u.c}"><span>Next, ${esc(D.sources[E[un].src][0])}</span><b>${esc(E[un].title)}</b></button>` : `<button type="button" class="mt-next" data-lib="tales" style="--c:${u.c}"><span>${us.length < u.s.length ? 'The rest belongs to Avengers: Doomsday' : 'That was the last step'}</span><b>Choose another storyline</b></button>`}`);
    }
    const taleBtn = q => `<button type="button" class="mt-chip mt-tc" data-tale="${q.id}" style="--c:${q.c}">${esc(q.n)}</button>`;
    const span = q => { const l = shown(q), n = new Set(l.map(i => E[i].src)).size; return `${l.length} steps through ${n} titles`; };
    const hush = q => shown(q).length < q.s.length ? `<p class="mt-cr">${q.s.length - shown(q).length} more steps belong to <i>Avengers: Doomsday</i> and stay hidden until you reveal it at the right-hand end of the map.</p>` : '';
    function paintTale(k) {
      again = () => paintTale(k);
      const q = TALE[k], l = shown(q);
      show(bar('Storyline') + `<div class="mt-scroll"><h3>${esc(q.n)}</h3><p class="mt-in">${span(q)}</p><p>${esc(q.text)}</p>
        <ol class="mt-story mt-steps" style="--c:${q.c}">${l.map((i, n) => `<li><button type="button" data-e="${i}">${esc(E[i].title)}</button><em>${esc(name(E[i]))}${comma}${esc(E[i].d)}</em><p>${esc(q.why[n] || WAIT)}</p></li>`).join('')}</ol>${hush(q)}</div><button type="button" class="mt-next" data-e="${l[0]}" style="--c:${q.c}"><span>Start with step 1</span><b>${esc(E[l[0]].title)}</b></button>`);
      st.sel = null;
    }
    const chapText = (c, t) => esc(t).replace(/\[([\w-]+)(?::([\w-]+))?\|([^\]]+)\]/g, (q, a, b, w) => b ? (shield && a === 'title' && b === 'dd' ? w : `<a role="button" tabindex="0" class="mt-w" data-${a === 'title' ? 'src' : a}="${b}">${w}</a>`) : E[a] && isTold(E[a]) ? `<a role="button" tabindex="0" class="mt-w" data-look="${a}">${w}<sup>${c.ev.indexOf(a) + 1}</sup></a>` : w);
    function openStory(k, back) {                                               // '' opens at the list of chapters, back returns to where the reader was
      if (!lib.hidden) library(false); if (rp) replay(); play(false); st.grow = 1; if (st.tm) view(0); shutGroup(); st.web = 0; $('.mt-web').setAttribute('aria-pressed', 'false'); if (st.told < PRE) setTold(shield ? PRE : LAST);
      const y = back && k ? mem.y : 0, w = back ? mem.q : ''; st.sel = null; st.hc = null; paintStory(); chapter(k || null, 1);
      const q = panel.querySelector('.mt-scroll'), to = k && q.querySelector(`[data-c="${k}"]`); q.scrollTop = to ? to.offsetTop + (y || -4) : y; const b = to && w && to.querySelector(w);
      if (b) { b.classList.add('on'); b.focus({ preventScroll: true }); if (b.dataset.look) { st.sel = b.dataset.look; relayout = true; } } mem.q = w; spot();
    }
    function paintStory() {
      again = paintStory; const on = (c, t) => `<button type="button" class="mt-next mt-on" data-chap="${c.id}" style="--c:#e6bd72"><span>${t}, chapter ${c.n}</span><b>${esc(c.title)}</b></button>`; const l = chaps(), at = st.fol && st.fol.t === 'chap' ? st.fol.k : null;
      show(`<div class="mt-bar"><span class="mt-cn" role="status"></span><button type="button" class="mt-b" data-cstep="-1" aria-label="Previous chapter">${svg('l')}</button><button type="button" class="mt-b" data-cstep="1" aria-label="Next chapter">${svg('r')}</button><button type="button" class="mt-b" data-close aria-label="Close the story and see the whole map">${svg('x')}</button></div>
        <div class="mt-scroll mt-book" tabindex="0" role="region" aria-label="The story in chapters"><section data-c=""><h3>${esc(D.story[0])}</h3>${D.story[1].split('~~').map(t => `<p>${esc(t)}</p>`).join('')}${on(l[0], 'Start')}<p class="mt-cr mt-sm">Close this panel to search or explore the map.</p>
          <ol class="mt-toc">${l.map(c => `<li><button type="button" data-chap="${c.id}"><i>${c.n}</i><span><b>${esc(c.title)}</b><em>${esc(c.when)}</em></span></button></li>`).join('')}</ol>${shield && CH.some(c => c.sp) ? `<p class="mt-cr">The last chapter is <i>Avengers: Doomsday</i>. It stays hidden until you ask for it.</p>` : ''}</section>
        ${l.map(c => `<section data-c="${c.id}">${c.pic ? `<div class="mt-pic">${pic(c.pic, 1, 1)}</div>` : ''}<p class="mt-num">Chapter ${c.n}<span>${esc(c.when)}</span></p><h3>${esc(c.title)}</h3>${(c.p.length ? c.p : [WAIT]).map(t => `<p>${chapText(c, t)}</p>`).join('')}${l[c.n] ? on(l[c.n], 'Next') : ''}</section>`).join('')}
        ${shield ? `<section class="mt-last"><p>That is everything before <i>Avengers: Doomsday</i>, which opened on December 18, 2026.</p><button type="button" class="mt-b mt-go" data-doom>Read what happens in Doomsday</button></section>` : CH.some(c => c.sp) ? `<section class="mt-last"><button type="button" class="mt-b mt-wide" data-hide>Hide Doomsday again</button></section>` : ''}</div>`, 1);
      const q = panel.querySelector('.mt-scroll'); if (at) { const to = q.querySelector(`[data-c="${at}"]`); if (to) q.scrollTop = to.offsetTop - 4; }
      mark(); let wait = 0; q.addEventListener('scroll', () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; const y = q.scrollTop + q.clientHeight * .38; let c = null; for (const x of q.querySelectorAll('[data-c]')) if (x.offsetTop <= y) c = x.dataset.c; if (q.isConnected) { chapter(c || null); spot(); } }); }, { passive: true });
    }
    function mark() { const c = st.fol && st.fol.t === 'chap' ? CHI[st.fol.k] : null, l = chaps(), n = panel.querySelector('.mt-cn'); if (!n) return; n.innerHTML = c ? `Chapter ${c.n} of ${l.length}` : 'The whole story'; panel.querySelector('[data-cstep="-1"]').disabled = !c; panel.querySelector('[data-cstep="1"]').disabled = !!c && c.n >= l.length; goText(); }
    function chapter(k, force) {                                                // moves the map to the chapter being read
      const was = st.fol && st.fol.t === 'chap' ? st.fol.k : null; if (!force && was === k) return;
      st.sel = null; panel.querySelectorAll('.mt-w.on').forEach(b => b.classList.remove('on'));
      const f = $('.mt-follow'); f.hidden = true; $('.mt-find').hidden = false;
      if (!k) { st.fol = null; st.tz = zmin(); st.tx = small ? E.snap.x : (shield ? D.wall : D.end) / 2; }
      else {
        const c = CHI[k]; if (c.ev.some(i => !isTold(E[i]))) setTold(shield ? PRE : LAST); const ev = c.ev.map(i => E[i]).filter(isTold); st.fol = { t: 'chap', k, c: rgb('#e6bd72'), n: c.title, on: new Set(ev.map(e => e.s)) };
        // One trip to another time can stretch a chapter across the whole map, so frame the stretch that holds most of its moments.
        const xs = ev.map(e => e.x).sort((p, q) => p - q), m = Math.ceil(xs.length * .75); let a = xs[0], b = xs[xs.length - 1], w = (b - a) * .6;
        for (let i = 0; i + m <= xs.length; i++) if (xs[i + m - 1] - xs[i] < w) { w = xs[i + m - 1] - xs[i]; a = xs[i]; b = xs[i + m - 1]; }
        if (ev.length) { st.tz = clamp((W - side() - (small ? 90 : 210)) / Math.max(b - a, 3), zmin(), 40); st.tx = (a + b) / 2; }
      }
      mark(); relayout = true; kick();
    }
    function look(id, b, n) {                                                   // a link in the story: show the moment on the map and keep reading
      mem.q = `[data-look="${id}"]`; spot(); if (st.sel === id) { if (n < 2) select(id); return; }
      panel.querySelectorAll('.mt-w.on').forEach(q => q.classList.remove('on')); b.classList.add('on'); st.sel = id; const e = E[id], z = clamp(st.tz, small ? 9 : 10, 40); goto(e.x, z);
    }
    function paintStrand(id) {
      again = () => paintStrand(id);
      shutGroup(); const s = S[id], ev = s.ev.filter(isTold);
      show(bar('Reality') + `<div class="mt-scroll"><h3 style="color:${s.c}">${esc(s.name)}</h3><p>${esc(s.text || WAIT)}</p>${s.why ? `<h4>How it starts</h4><p>${esc(s.why)}</p>` : ''}${s.how ? `<h4>How it ends</h4><p>${esc(s.how)}${shield ? '' : ' ' + (s.fate === 'merged' ? 'What is left of it becomes part of Battleworld.' : '')}</p>` : ''}${s.p ? `<h4>Splits off from</h4><p class="mt-when">${realBtn(S[s.p])}</p>` : ''}${groupsOf(b => b.e.s === id)}<h4>${ev.length === 1 ? 'The one moment' : `All ${ev.length} moments`} here</h4><ul>${ev.map(o => row(o, 1)).join('')}</ul><p class="mt-cr">${esc(s.note)}${stop.trim()}</p></div>`);
      st.sel = null; relayout = true; kick();
    }
    const lead = k => { const l = EV.filter(e => e.src === k), p = l.filter(e => e.pic); return p.find(e => e.i === 1) || p[0] || l[0]; };
    const near = (k, way, t) => { const l = Object.entries(NEAR[k][way]).filter(([q]) => srcIdx[q] <= lim()).sort((a, b) => b[1] - a[1] || srcIdx[a[0]] - srcIdx[b[0]]); return l.length ? `<h4>${t}</h4><p class="mt-when">${l.slice(0, 8).map(([q, n]) => `<button type="button" class="mt-chip" data-src="${q}">${esc(D.sources[q][0])}${n > 1 ? `<i>${n} links</i>` : ''}</button>`).join('')}${l.length > 8 ? `<span class="mt-mut">and ${l.length - 8} more</span>` : ''}</p>` : ''; };
    function paintSource(k) {                                                    // the whole story, in the order the title tells it
      again = () => paintSource(k);
      const s = D.sources[k], f = D.facts[k] || ['', '', '', []], ev = EV.filter(e => e.src === k && isTold(e)).sort((a, b) => a.k - b.k); if (!ev.length) return;
      const nx = SRC[srcIdx[k] + 1], pv = SRC[srcIdx[k] - 1], nav = (q, t) => q && srcIdx[q] <= lim() ? `<li><button type="button" class="np" data-src="${q}"><span><b>${esc(D.sources[q][0])}</b><em>${t}, ${when(q)}</em></span></button></li>` : '';
      show(bar(esc(s[3])) + `<div class="mt-scroll">${head(lead(k).pic, `<span>${KINDS[s[2]]}, ${when(k)}</span>`)}<h3>${esc(s[0])}</h3>
        ${f[2] ? `<p>${esc(f[2])}</p>` : ''}${f[0] || f[1] ? `<p class="mt-in">${[f[0], f[1]].filter(Boolean).map(esc).join(cn ? comma : stop)}</p>` : ''}
        ${f[3].length ? `<h4>Who is in it</h4><ul class="mt-cast">${f[3].map(([w, a]) => `<li>${P[w] ? `<button type="button" data-who="${w}">${esc(P[w][0])}</button>` : `<b>${esc(w)}</b>`}<span>${esc(a)}</span></li>`).join('')}</ul>` : ''}
        ${near(k, 'in', 'Picks up from')}${near(k, 'out', 'Carries on in')}
        <h4>The whole story</h4><ol class="mt-story">${ev.map(o => `<li><button type="button" data-e="${o.id}">${esc(o.title)}</button><em>${esc(o.d)}${o.s === '616' ? '' : comma + esc(S[o.s].short)}</em><p>${esc(o.text)}</p></li>`).join('')}</ol>
        ${groupsOf(b => b.src === k)}<h4>Other releases</h4><ul>${nav(nx, 'Next')}${nav(pv, 'Before')}</ul>${credit(lead(k).pic)}</div>`);
      st.sel = null;
    }
    function paintWho(k) {
      again = () => paintWho(k);
      const p = P[k], ev = EV.filter(e => isTold(e) && e.who.includes(k)), src = [...new Set(ev.map(e => e.src))].sort((a, b) => srcIdx[a] - srcIdx[b]), wl = [...new Set(ev.map(e => e.s))], f = ev.find(e => e.pic && e.i === 1 && e.who[0] === k) || ev.find(e => e.pic && e.who[0] === k);
      show(bar(p[1] === 'person' ? 'Character' : p[1] === 'place' ? 'Place' : 'Object') + `<div class="mt-scroll">${f ? head(f.pic, '') : ''}<h3>${esc(p[0])}</h3>${p[3] ? `<p class="mt-in">Played by ${esc(p[3])}</p>` : ''}${p[4] ? `<p>${esc(p[4])}</p>` : ''}
        <h4>Appears in</h4><p class="mt-when">${src.map(q => `<button type="button" class="mt-chip" data-src="${q}">${esc(D.sources[q][0])}</button>`).join('')}</p>
        ${wl.length > 1 ? `<h4>In ${wl.length} realities</h4><p class="mt-when">${wl.map(q => realBtn(S[q])).join('')}</p>` : ''}
        <h4>${ev.length === 1 ? 'One moment' : `${ev.length} moments, in order of date`}</h4><ul>${ev.map(o => row(o, 1)).join('')}</ul>${f ? credit(f.pic) : ''}</div>`);
      st.sel = null;
    }

    /* ------------------------------------------------ groups of branches */
    function shutGroup() { if (!st.open) return; st.was = st.open; st.open = null; st.hw = null; relayout = true; }
    function openGroup(id, i) {
      const b = B.find(b => b.id === id); if (!b || b.rel > lim() || !isTold(b.e)) return;
      play(false); if (st.tm) view(0); const same = st.open === id; st.open = id; st.was = null; st.sel = null; st.hov = null; st.hw = i == null ? null : i;
      if (!same) {
        again = () => { const n = st.hw; st.open = null; openGroup(id, n); };
        if (st.fol) follow(null);
        show(bar('Branches') + `<div class="mt-scroll"><h3>${esc(b.label)}</h3><p class="mt-from"><button type="button" data-src="${b.src}">${esc(D.sources[b.src][0])}</button><span>${D.sources[b.src][1].slice(0, 4)}</span></p><p>${esc(b.text || WAIT)}</p>
          <h4>${b.rows.length === 1 ? 'The world' : `All ${b.rows.length} worlds`}</h4><ul class="mt-ws">${b.rows.map((w, n) => `<li data-w="${n}"><b>${esc(w[0])}</b><em>${[w[1] && w[1] !== w[0] && !w[0].includes(w[1]) ? w[1] : '', tr(RKIND[w[2]])].filter(Boolean).map(esc).join(comma)}</em><p>${esc(w[3])}</p></li>`).join('')}</ul>
          <h4>The moment they appear</h4><ul>${row(b.e, 1)}</ul></div>`);
        st.tz = clamp(st.tz, small ? 12 : 16, 40); const free = W - side(), room = shield ? (D.wall - b.x) * st.tz : 1e9;
        // Close to the wall there is no space on the right, so the disc moves over there and its worlds open to the left.
        st.tx = small ? (shield ? Math.min(b.x, D.wall - W / 2 / st.tz) : b.x) : room < 330 ? b.x - (free / 2 - 60) / st.tz : b.x + (free < 800 ? (free / 2 - 60) / st.tz : 0);
      }
      panel.querySelectorAll('[data-w]').forEach(l => l.classList.toggle('on', +l.dataset.w === st.hw));
      if (st.hw != null) { const l = panel.querySelector(`[data-w="${st.hw}"]`); if (l) { const q = panel.querySelector('.mt-scroll'), a = l.getBoundingClientRect(), o = q.getBoundingClientRect(); q.scrollTo({ top: q.scrollTop + a.top - o.top - Math.max(12, (o.height - a.height) / 2), behavior: reduce || !same ? 'auto' : 'smooth' }); } }
      relayout = true; kick();
    }
    panel.addEventListener('pointerover', e => { const l = st.open && e.pointerType !== 'touch' && e.target.closest('[data-w]'); if (l && +l.dataset.w !== st.hw) { st.hw = +l.dataset.w; kick(); } });

    /* ------------------------------------------------- every film and show */
    const SHELF = ['Phase One', 'Phase Two', 'Phase Three', 'Phase Four', 'Phase Five', 'Phase Six'];
    let shelf = '', tab = 'titles', libWas = null;
    function library(on, which) {
      if (which) { tab = which; shelf = ''; }
      if (on) fetchWords(); lib.hidden = !on; stage.classList.toggle('lib', on); if (!on) { if (libWas) libWas.focus({ preventScroll: true }); return; }
      libWas = document.activeElement; play(false); if (rp) replay(); drawLib(); lib.querySelector('.mt-b').focus({ preventScroll: true });
    }
    const ends = f => f === 'merged' ? 'gone' : GONE[f] ? 'gone' : f === 'void' ? 'void' : f === 'once' || f === 'unseen' || f === 'tva' ? 'once' : f === 'collapse' ? (shield ? 'once' : 'gone') : 'open';
    const ENDS = { pruned: 'Pruned by the TVA', destroyed: 'Destroyed', collapse: 'Not seen again', fades: 'Left open', averted: 'Prevented', left: 'Left behind', restored: 'Closed again', erased: 'Erased by time travel', void: 'Sent to the Void', unseen: 'Not seen again', open: 'Still standing', merged: 'Became part of Battleworld' };
    const glyph = f => `<svg class="mt-gl${ends(f)}" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">${ends(f) === 'gone' ? '<path d="M2 2l8 8M10 2l-8 8"/>' : ends(f) === 'open' ? '<circle cx="6" cy="6" r="4" class="f"/>' : '<circle cx="6" cy="6" r="4"/>'}</svg>`;
    // The route of a storyline in small: time runs right, other realities lie above and below.
    function route(q) {
      const l = shown(q).map(i => E[i]), X = e => (6 + e.x / D.wall * 228).toFixed(1), Y = e => (26 + laneAt(S[e.s], e.x) * 1.9).toFixed(1); let p = '';
      l.forEach((e, i) => { if (!i) { p = `M${X(e)} ${Y(e)}`; return; } const o = l[i - 1], h = clamp(Math.abs(X(e) - X(o)) * .22, 1.5, 15) * (e.x < o.x ? 1 : -1), m = (+X(o) + +X(e)) / 2; p += `Q${m.toFixed(1)} ${((+Y(o) + +Y(e)) / 2 + h * 1.6).toFixed(1)} ${X(e)} ${Y(e)}`; });
      return `<svg class="mt-route" viewBox="0 0 240 52" aria-hidden="true"><path d="M2 26h236" class="t"/><path d="${p}"/>${l.map(e => `<circle cx="${X(e)}" cy="${Y(e)}" r="2"/>`).join('')}</svg>`;
    }
    function openTale(k, i) { if (!lib.hidden) library(false); st.grow = 1; if (st.tm) view(0); select(null); if (st.told < PRE) setTold(shield ? PRE : LAST); follow('tale', k); if (i != null) select(TALE[k].s[i]); }
    function drawLib() {
      const tabs = `<div class="mt-seg mt-tabs" role="group" aria-label="List">${[['tales', 'Storylines'], ['titles', SRC.length + ' titles'], ['worlds', WORLDS + ' realities']].map(([k, n]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</div>`;
      const top = kinds => `<div class="mt-libbar">${tabs}${kinds.length ? `<div class="mt-seg mt-kinds" role="group" aria-label="Show">${kinds.map(([k, n]) => `<button type="button" data-kind="${k}" aria-pressed="${k === shelf}">${n}</button>`).join('')}</div>` : ''}<span class="mt-gap"></span><button type="button" class="mt-b" data-shut aria-label="Close the list">${svg('x')}</button></div>`;
      if (tab === 'tales') {
        lib.innerHTML = top([]) + `<div class="mt-shelves"><p class="mt-note">Each one follows a single thread through many films and shows, step by step, and says how one step leads to the next.</p><div class="mt-shelf mt-wl mt-tl">${TALES.map(q => `<button type="button" data-tale="${q.id}" style="--c:${q.c}">${route(q)}<b>${esc(q.n)}</b><em>${span(q)}</em><p>${esc(q.text)}</p></button>`).join('')}</div></div>`;
        return;
      }
      if (tab === 'worlds') {
        const main = D.strands.filter(s => s.ev.some(isTold)), off = D.strands.length - main.length, card = (attr, n, sub, f, x, c) => `<button type="button" ${attr}${c ? ` style="--c:${c}"` : ''}><b>${esc(n)}</b><em>${glyph(f)}${esc(sub)}</em><p>${esc(x)}</p></button>`, on = f => !shelf || ends(f) === shelf;
        const sec = (h, n, l) => l.length ? `<h4>${h} <span>${n}</span></h4><div class="mt-shelf mt-wl">${l.join('')}</div>` : '';
        lib.innerHTML = top([['', 'Everything'], ['open', 'Still there'], ['gone', 'Pruned or destroyed'], ['void', 'In the Void'], ['once', 'Not seen again']]) + `<div class="mt-shelves">${sec('Realities with their own line', main.filter(s => on(fateOf(s))).length, main.filter(s => on(fateOf(s))).map(s => card(`data-line="${s.id}"`, s.name, ENDS[fateOf(s)], fateOf(s), s.text || '', s.c)))}
          ${off ? `<p class="mt-note">${off} more belong to <i>Avengers: Doomsday</i> and stay hidden until you ask for them.</p>` : ''}
          ${B.filter(b => b.rel <= lim() || shield && b.rel < srcIdx.dd).map(b => { const l = b.rows.map((w, i) => [w, i]).filter(([w]) => on(w[2])); return sec(esc(b.label) + comma + esc(D.sources[b.src][0]), l.length, l.map(([w, i]) => card(`data-g="${b.id}" data-wi="${i}"`, w[0], [w[1] && !w[0].includes(w[1]) ? w[1] : '', tr(RKIND[w[2]])].filter(Boolean).join(comma), w[2], w[3]))); }).join('')}</div>`;
        return;
      }
      const groups = [...new Set(SHELF.concat(SHELF.map(tr), SRC.map(k => D.sources[k][3])))];
      const on = k => !shelf || D.sources[k][2] === shelf || (shelf === 'short' && D.sources[k][2] === 'special');
      lib.innerHTML = top([['', 'Everything'], ['film', 'Films'], ['series', 'Series'], ['animation', 'Animation'], ['short', 'Shorts and specials']]) + `
        <div class="mt-shelves">${groups.map(gr => { const l = SRC.filter(k => D.sources[k][3] === gr && on(k)); return l.length ? `<h4>${esc(gr)} <span>${l.length}</span></h4><div class="mt-shelf">${l.map(k => { const s = D.sources[k], n = EV.filter(e => e.src === k).length, hide = shield && k === 'dd'; return `<button type="button" data-title="${k}"><span class="mt-th">${pic(lead(k).pic, 0, 1)}</span><b>${esc(s[0])}</b><em>${s[1].slice(0, 4)}, ${hide ? 'hidden until you ask' : n + (n === 1 ? ' moment' : ' moments')}</em></button>`; }).join('')}</div>` : ''; }).join('')}</div>`;
    }
    const ready = () => { library(false); st.grow = 1; if (st.tm) view(0); select(null); if (st.told < PRE) setTold(shield ? PRE : LAST); };
    function openTitle(k) {
      library(false); st.grow = 1; if (st.tm) view(0); select(null);
      if (shield && k === 'dd') { follow(null); setTold(PRE); st.tx = maxX(); st.tz = Math.max(st.tz, small ? 14 : 18); relayout = true; kick(); return; }
      if (srcIdx[k] > st.told) setTold(shield ? PRE : LAST); follow('src', k);
    }
    function follow(t, k) {
      if (t) shutGroup(); const rd = ret || stage.classList.contains('read'), f = $('.mt-follow'); $('.mt-find').hidden = !!t; f.hidden = !t;
      if (!t) { const was = st.fol; st.fol = null; if (was && !st.sel && !st.open) { ret = 0; panel.hidden = true; stage.classList.remove('read'); goText(); } relayout = true; kick(); return; }
      const u = t === 'tale' && TALE[k], ev = u ? u.s.map(i => E[i]) : EV.filter(e => t === 'who' ? e.who.includes(k) : t === 'src' ? e.src === k : e.s === k), c = u ? u.rgb : t === 'strand' ? S[k].rgb : t === 'src' ? S[ev[0].s].rgb : rgb(THREAD[k] || S[ev[0].s].c);
      st.fol = { t, k, c, n: u ? u.n : t === 'who' ? P[k][0] : t === 'src' ? D.sources[k][0] : S[k].name };
      const seen = ev.filter(isTold); st.fol.on = new Set(seen.map(e => e.s)); f.querySelector('i').style.background = css(c, 1); f.querySelector('b').textContent = st.fol.n; f.querySelector('span').textContent = u ? `${seen.length} steps` : `${seen.length} ${seen.length === 1 ? 'moment' : 'moments'}`;
      if (st.sel && !inFol(E[st.sel])) select(null); if (rd) ret = 1; if (u) paintTale(k); else if (t === 'src') paintSource(k); else if (t === 'who') paintWho(k); else paintStrand(k);
      if (seen.length && st.tm < .5) {
        // One flashback can stretch a title across the whole map, so frame the stretch that holds most of its moments.
        const xs = seen.map(e => e.x).sort((p, q) => p - q), m = Math.ceil(xs.length * (u ? 1 : .7)); let a = xs[0], b = xs[xs.length - 1], w = u ? 0 : (b - a) * .4;
        for (let i = 0; i + m <= xs.length; i++) if (xs[i + m - 1] - xs[i] < w) { w = xs[i + m - 1] - xs[i]; a = xs[i]; b = xs[i + m - 1]; }
        st.tz = clamp((W - side() - (small ? 120 : 260)) / Math.max(b - a, 3), zmin(), 60); st.tx = (a + b) / 2; } else if (seen.length) st.tx = seen[0].x;
      relayout = true; kick();
    }
    const THREAD = { steve: '#6fb2ff', tony: '#ff6a4d', thor: '#8fd3ff', loki: '#5fe08a', peter: '#ff5f5f', wanda: '#ff4f7b', nat: '#ff8a5c', doom: '#6fe3a0', space: '#59b8ff', mind: '#ffe066', time: '#62e57c', reality: '#ff4b4b', power: '#c377ff', soul: '#ffab45', stones: '#ffffff', mjolnir: '#b8d4ff', shield: '#7fb4ff', strange: '#ffb04a', bruce: '#7ee06a', thanos: '#b98cff', peggy: '#ff7f8f', bucky: '#b9c6d6', logan: '#ffd84a', wade: '#ff4d4d', kang: '#b38cff' };

    function setTold(i, quiet) {
      i = +i; st.told = i; told.value = i; const s = D.sources[SRC[i]]; toldOut.innerHTML = `<i>${esc(s[0])}</i> <span>${new Date(s[1] + 'T12:00').toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>`;
      if (st.sel && !isTold(E[st.sel])) select(null); seenTargets(); relayout = true; if (!quiet) kick();
    }
    function reveal() { shield = false; place(); try { localStorage.setItem('mt-doomsday', '1'); } catch (e) { /* private mode */ } setTold(LAST); const u = taleOf(); if (st.fol) follow(null); select(null); if (u) { follow('tale', u.id); listBuilt = false; buildList(); return; } goto(E.xwar.x + 3, st.tm > .5 ? 0 : Math.max(st.tz, small ? 20 : 34)); listBuilt = false; buildList(); }
    let rp = 0; const AGAIN = 'Replay<span> by release</span>';
    function replay() {
      clearInterval(rp); rp = 0; const b = $('.mt-replay'); if (b.dataset.on) { delete b.dataset.on; b.innerHTML = AGAIN; return; }
      b.dataset.on = 1; b.textContent = 'Stop'; play(false); if (st.tm > .5) view(0); select(null); follow(null); fit(); const end = shield ? PRE : LAST; let i = 0; setTold(0);
      rp = setInterval(() => { if (++i > end || !vis) { clearInterval(rp); rp = 0; delete b.dataset.on; b.innerHTML = AGAIN; setTold(end); return; } setTold(i); }, 230);
    }

    /* ------------------------------------------------------------ search */
    const ITEMS = [];
    const seenIn = {}; EV.forEach(e => new Set(e.who).forEach(k => { seenIn[k] = (seenIn[k] || 0) + 1; }));
    Object.keys(P).forEach(k => { const n = seenIn[k] || 0; if (P[k][2] === '1') ITEMS.push({ t: 'who', k, n: P[k][0], g: P[k][1] === 'person' ? 'Characters' : 'Objects and places', c: n }); });
    SRC.forEach(k => ITEMS.push({ t: 'src', k, n: D.sources[k][0], g: 'Films and series', c: EV.filter(e => e.src === k).length, y: D.sources[k][1].slice(0, 4) }));
    D.strands.forEach(s => ITEMS.push({ t: 'strand', k: s.id, n: s.name, g: 'Realities', c: s.ev.length }));
    B.forEach(b => b.rows.forEach((w, i) => ITEMS.push({ t: 'world', k: b.id, w: i, n: w[0] + (w[1] && !w[0].includes(w[1]) ? (cn ? `（${w[1]}）` : ' (' + w[1] + ')') : ''), g: 'Branches', c: 0, y: D.sources[b.src][0], b })));
    TALES.forEach(q => ITEMS.push({ t: 'tale', k: q.id, n: q.n, g: 'Storylines', c: q.s.length }));
    ITEMS.sort((a, b) => b.c - a.c);
    // The Chinese page can be searched in English too: the English names come with the first Latin letters typed.
    let latin = null; const english = q => {
      const src = fig.dataset.src.replace('/data/zh/', '/data/'); if (latin || !/[a-z]{2}/.test(q) || src === fig.dataset.src) return; latin = {};
      load(src).then(T => { const l = {}, put = (t, k, n) => { l[t + ':' + k] = n; }; for (const k in T.people) put('who', k, T.people[k][0]); for (const k in T.sources) put('src', k, T.sources[k][0]); T.strands.forEach(o => put('strand', o.id, o.name)); T.tales.forEach(o => put('tale', o.id, o.n)); T.events.forEach(o => put('ev', o.id, o.title)); T.groups.forEach(b => b.rows.forEach((w, i) => put('world', b.id + ':' + i, w[0] + ' (' + w[1] + ')'))); latin = l; if (!opts.hidden) search(); }).catch(() => { latin = null; });
    }, names = o => { const e = latin && latin[o.t + ':' + o.k + (o.t === 'world' ? ':' + o.w : '')]; return e ? [o.n, e] : [o.n]; };
    let found = [], cur = -1, best = 0; const told1 = k => EV.filter(e => isTold(e) && e.who.includes(k)).length;
    function search() {
      const q = input.value.trim().toLowerCase(), G = ['Characters', 'Objects and places', 'Films and series', 'Storylines', 'Realities', 'Branches', 'Moments']; found = [];
      if (cn) english(q);
      const rank = o => Math.min(...names(o).map(n => { n = n.toLowerCase(); return n.startsWith(q) ? 0 : n.includes(q) && /[\s\-('"·]/.test(n[n.indexOf(q) - 1] || '') || (' ' + n).includes(' ' + q) ? 1 : 2; }));
      const pool = q ? ITEMS.concat(EV.filter(isTold).map(e => ({ t: 'ev', k: e.id, n: e.title, g: 'Moments', y: e.d, c: 0 }))) : ITEMS;
      for (const gr of G) found.push(...pool.filter(o => o.g === gr && (!q || names(o).some(n => n.toLowerCase().includes(q))) && (o.t !== 'strand' || S[o.k].ev.some(isTold)) && (o.t !== 'src' || srcIdx[o.k] <= lim()) && (o.t !== 'world' || (q && o.b.rel <= lim() && isTold(o.b.e))) && (o.t !== 'who' || told1(o.k))).sort((a, b) => q ? rank(a) - rank(b) : 0).slice(0, q ? (gr === 'Films and series' ? 12 : 8) : gr === 'Characters' ? 10 : 6));
      let last = ''; opts.innerHTML = found.length ? found.map((o, i) => `${o.g !== last ? (last = o.g, `<li role="presentation" class="g">${o.g}</li>`) : ''}<li role="option" id="mt-o${i}" data-i="${i}" aria-selected="false"><span>${esc(o.n)}</span><em>${o.y || (o.t === 'who' ? told1(o.k) : o.t === 'strand' ? S[o.k].ev.filter(isTold).length : o.t === 'tale' ? shown(TALE[o.k]).length : o.c)}</em></li>`).join('') : '<li role="presentation" class="g">Nothing by that name</li>';
      best = q ? found.reduce((a, o, i) => rank(o) < rank(found[a]) ? i : a, 0) : 0; cur = -1; opts.hidden = false; input.setAttribute('aria-expanded', 'true');
    }
    const shut = () => { opts.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
    const pick = o => { if (!o) return; shut(); input.value = ''; input.blur(); o.t === 'ev' ? select(o.k) : o.t === 'world' ? openGroup(o.k, o.w) : follow(o.t, o.k); stage.focus({ preventScroll: true }); };
    input.addEventListener('focus', search); input.addEventListener('input', search); input.addEventListener('blur', () => setTimeout(shut, 120));
    input.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (opts.hidden) search(); if (!found.length) return; cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; opts.querySelectorAll('[role=option]').forEach((o, i) => { o.setAttribute('aria-selected', String(i === cur)); if (i === cur) { o.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', o.id); } }); }
      else if (e.key === 'Enter') { e.preventDefault(); pick(found[cur < 0 ? best : cur]); } else if (e.key === 'Escape') { shut(); input.blur(); }
    });
    opts.addEventListener('pointerdown', e => { const o = e.target.closest('[data-i]'); if (o) { e.preventDefault(); pick(found[+o.dataset.i]); } });

    /* ------------------------------------------------------------- input */
    const hitAt = (x, y) => {                                                    // a card or label first, else the nearest dot
      let dot = null, far = 1e9;
      for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i], b = h.b; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; if (!h.e || h.card) return h; const d = Math.hypot(x - (b[0] + b[2]) / 2, y - (b[1] + b[3]) / 2); if (d < far) { far = d; dot = h; } }
      return dot;
    };
    const pts = new Map(); let drag = null, pinch = 0;
    c2.addEventListener('pointerdown', e => {
      if (e.button) return; c2.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]);
      drag = { x: e.offsetX, y: e.offsetY, tx: st.tx, moved: false, v: 0, t: performance.now() };
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    });
    c2.addEventListener('pointermove', e => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && d) zoom(d / pinch, (a[0] + b[0]) / 2); pinch = d; drag.moved = true; return; }
      if (drag) {
        const dx = e.offsetX - drag.x; if (!drag.moved && Math.hypot(dx, e.offsetY - drag.y) < 5) return; if (!drag.moved) { drag.moved = true; play(false); stage.classList.add('drag'); }
        const n = drag.tx - dx / (st.tm > .5 ? W / 14 : st.tz), t = performance.now(); drag.v = (n - st.tx) / Math.max(t - drag.t, 4); drag.t = t; st.tx = n; if (st.tm < .5) st.x = clamp(n, minX(), maxX()); kick(); return;
      }
      if (e.pointerType === 'touch') return;
      const h = hitAt(e.offsetX, e.offsetY), id = h && h.e ? h.e.id : null, hg = h && h.g ? h.g.id : null, hc = h && h.ch || null, hw = h && h.w != null ? h.w : null; c2.style.cursor = h ? 'pointer' : 'grab'; if (id !== st.hov || hg !== st.hg || hc !== st.hc || (hw !== null && hw !== st.hw)) { st.hov = id; st.hg = hg; st.hc = hc; if (hw !== null) st.hw = hw; kick(); }
    });
    const up = e => {
      pts.delete(e.pointerId); if (pts.size) { drag = null; pinch = 0; return; } if (!drag) return; stage.classList.remove('drag');
      if (!drag.moved && e.type === 'pointerup') { const h = hitAt(e.offsetX, e.offsetY); if (h && h.g) { st.hov = null; openGroup(h.g.id, h.w); } else if (h && h.ch) openStory(h.ch); else if (h && h.e) { play(false); select(h.e.id, st.tm < .5 && st.tz > 12 && !small); } else if (h && h.s) follow('strand', h.s.id); else if (stage.classList.contains('read')) { st.sel = null; mem.q = ''; panel.querySelectorAll('.mt-w.on').forEach(q => q.classList.remove('on')); relayout = true; } else if (ret) openStory(mem.k || '', 1); else if (!panel.hidden) select(null); }
      else if (performance.now() - drag.t < 60 && !reduce) st.tx += clamp(drag.v * 190, -22, 22);
      drag = null; relayout = true; kick();
    };
    c2.addEventListener('pointerup', up); c2.addEventListener('pointercancel', up);
    c2.addEventListener('pointerleave', () => { if (st.hov || st.hg) { st.hov = st.hg = null; kick(); } });
    stage.addEventListener('wheel', e => {
      if (e.target.closest('.mt-panel, #mt-opts, .mt-lib')) return; const full = document.fullscreenElement === stage || stage.classList.contains('max');
      if (e.ctrlKey || e.metaKey || (full && Math.abs(e.deltaY) > Math.abs(e.deltaX))) { e.preventDefault(); zoom(Math.exp(-clamp(e.deltaY, -60, 60) * (e.ctrlKey ? .011 : .006)), e.offsetX); }
      else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); play(false); st.tx += e.deltaX / (st.tm > .5 ? 60 : st.tz); kick(); }
    }, { passive: false });
    const miniGo = e => { if (!mst) return; const x = (e.offsetX - 6) / (mst.w - 12) * (D.end + 2); play(false); st.tx = clamp(x, 0, maxX()); if (st.tm < .5 && st.tz < zmin() * 1.4) st.tz = small ? 14 : 18; relayout = true; kick(); };
    mini.addEventListener('pointerdown', e => { mini.setPointerCapture(e.pointerId); miniGo(e); }); mini.addEventListener('pointermove', e => { if (e.buttons) miniGo(e); });

    stage.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!lib.hidden) { if (e.key === 'Escape') { e.preventDefault(); library(false); } return; }
      if (e.target.matches('a.mt-w') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.target.click(); return; }
      if (e.target !== stage && (e.target.matches('input') ? e.key !== 'Escape' : !/^(Escape|ArrowLeft|ArrowRight)$/.test(e.key))) return; const k = e.key; let ok = true;
      if (stage.classList.contains('read') && /^Arrow(Left|Right)$/.test(k)) panel.querySelector(`[data-cstep="${k === 'ArrowRight' ? 1 : -1}"]`).click(); else if (k === 'ArrowRight') { play(false); step(1); } else if (k === 'ArrowLeft') { play(false); step(-1); } else if (k === '+' || k === '=') zoom(1.5); else if (k === '-') zoom(1 / 1.5); else if (k === ' ') { if (stage.classList.contains('read')) ok = false; else play(!st.play); } else if (k === 'f' || k === 'F') view(st.tm ? 0 : 1); else if (k === 'Home') { st.tx = 0; kick(); } else if (k === 'End') { st.tx = maxX(); kick(); } else if (k === 'Escape') { if (stage.classList.contains('read')) panel.querySelector('[data-close]').click(); else if (ret) openStory(mem.k || '', 1); else if (!panel.hidden) select(null); else if (st.fol) follow(null); else if (stage.classList.contains('max')) full(); } else ok = false;
      if (ok) { e.preventDefault(); }
    });
    stage.addEventListener('click', e => {
      const b = e.target.closest('button, a.mt-w'); if (!b) return; const d = b.dataset;
      if (b.matches('a.mt-w') && !d.look) { mem.q = d.who ? `[data-who="${d.who}"]` : `[data-src="${d.src}"]`; spot(); }
      if (d.watch) { const v = D.videos[d.watch]; play(false); b.parentNode.classList.add('on'); b.parentNode.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${d.watch}?autoplay=1&rel=0" title="${esc(v[0])}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; }
      else if (d.tab) { tab = d.tab; shelf = ''; drawLib(); lib.querySelector(`[data-tab="${tab}"]`).focus({ preventScroll: true }); } else if (d.g) { if (!lib.hidden) ready(); openGroup(d.g, d.wi == null ? null : +d.wi); } else if (d.line) { ready(); follow('strand', d.line); } else if (d.kind != null) { shelf = d.kind; drawLib(); lib.querySelector(`[data-kind="${shelf}"]`).focus({ preventScroll: true }); } else if (d.title) openTitle(d.title); else if ('shut' in d) library(false); else if (d.lib) library(true, d.lib); else if (d.look) look(d.look, b, e.detail); else if ('back' in d) openStory(mem.k || '', 1); else if (b.classList.contains('mt-go') && d.chap === '' && !(stage.classList.contains('read') && st.fol) && saved()) openStory(mem.k, mem.y > 0); else if ('hide' in d) { try { localStorage.removeItem('mt-doomsday'); } catch (e) { /* private mode */ } location.reload(); } else if (d.chap != null) openStory(d.chap); else if (d.cstep) { const l = chaps(), i = st.fol && st.fol.t === 'chap' ? CHI[st.fol.k].n - 1 : -1, c = l[i + +d.cstep]; openStory(c ? c.id : ''); } else if ('doom' in d) { reveal(); openStory(CH[CH.length - 1].id); } else if (d.tale) openTale(d.tale, null);
      else if (b.classList.contains('mt-web')) { st.web = st.web ? 0 : 1; b.setAttribute('aria-pressed', String(!!st.web)); if (st.web) { if (st.tm) view(0); select(null); follow(null); fit(); } relayout = true; kick(); }
      else if (d.m != null) view(+d.m); else if (b === playB) play(!st.play); else if (d.step) { play(false); step(+d.step); } else if ('close' in d) { const rd = stage.classList.contains('read') || (st.fol && st.fol.t === 'chap'); if (rd) { select(null); follow(null); if (st.tm < .5) fit(); } else select(null); stage.focus({ preventScroll: true }); } else if (d.e) { play(false); select(d.e); } else if (d.who) follow('who', d.who); else if (d.src) follow('src', d.src); else if (d.strand) follow('strand', d.strand);
      else if (b.closest('.mt-follow')) { follow(null); stage.focus({ preventScroll: true }); } else if (b.closest('.mt-wall')) reveal(); else if (b.classList.contains('mt-full')) full(); else if (b.classList.contains('mt-replay')) replay(); else if (b.closest('.mt-zoom')) zoom(b === zoomB[0] ? 1.7 : 1 / 1.7);
    });
    told.addEventListener('input', () => { if (rp) replay(); if (ret || stage.classList.contains('read')) { select(null); follow(null); fit(); } if (+told.value >= srcIdx.dd && shield) { setTold(PRE); st.tx = maxX(); kick(); return; } setTold(told.value); });
    function full() {
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      if (stage.requestFullscreen) stage.requestFullscreen().catch(max); else max();
    }
    const max = () => { const on = stage.classList.toggle('max'); document.documentElement.classList.toggle('mt-lock', on); size(); };
    document.addEventListener('fullscreenchange', () => setTimeout(size, 60));

    /* -------------------------------------------------- links in the prose */
    document.addEventListener('click', ev => {
      const a = ev.target.closest('a[data-mt]'); if (!a) return; ev.preventDefault(); const [c, v] = a.dataset.mt.split(':');
      const r = stage.getBoundingClientRect(); if (r.top < -80 || r.bottom > innerHeight + 120) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      st.grow = 1; play(false); if (rp) replay(); if (!lib.hidden) library(false);      // an open list would cover what the link points at
      if (c !== 'told' && c !== 'replay' && st.told < PRE) setTold(shield ? PRE : LAST);   // a rewound slider would hide what the link points at
      if (c === 'follow') { select(null); if (st.tm) view(0); follow('who', v); } else if (c === 'title') { select(null); if (st.tm) view(0); follow('src', v); } else if (c === 'go') { follow(null); if (st.tm) view(0); st.tz = Math.max(st.tz, small ? 16 : 24); select(v); } else if (c === 'fly') { follow(null); view(1); select(v || 'cave'); } else if (c === 'told') { select(null); follow(null); if (st.tm) view(0); setTold(srcIdx[v]); fit(); } else if (c === 'replay') replay(); else if (c === 'titles') library(true, 'titles'); else if (c === 'worlds' || c === 'tales') library(true, c); else if (c === 'tale') openTale(v); else if (c === 'story') openStory(v || ''); else if (c === 'web') { select(null); follow(null); if (st.tm) view(0); st.web = 1; $('.mt-web').setAttribute('aria-pressed', 'true'); relayout = true; fit(); } else if (c === 'group') { follow(null); openGroup(v); } else if (c === 'reality') { select(null); if (st.tm) view(0); follow('strand', v); } else if (c === 'all') { select(null); follow(null); if (st.tm) view(0); setTold(shield ? PRE : LAST); fit(); }
    });

    /* --------------------------------------------------------- text version */
    const listEl = document.querySelector('.mt-list'); let listBuilt = false;
    function buildList() {
      if (!listEl || listBuilt || !listEl.open) return; fetchWords(); if (!texts) { listEl.querySelector('div').textContent = 'Loading the text…'; return; } listBuilt = true;
      let out = chaps().map(c => `<h4>Chapter ${c.n}: ${esc(c.title)}</h4>${c.p.map(t => `<p>${esc(t).replace(/\[[^|\]]+\|([^\]]+)\]/g, '$1')}</p>`).join('')}`).join('') + TALES.map(q => `<h4>Storyline: ${esc(q.n)}</h4><p>${esc(q.text)}</p><ol>${q.s.map((i, n) => [E[i], q.why[n]]).filter(([e]) => !shield || e.rel < srcIdx.dd).map(([e, w]) => `<li><b>${esc(e.title)}</b> <span><i>${esc(name(e))}</i>${stop}${esc(e.d)}${stop.trim()}</span>${gap}${esc(w)}</li>`).join('')}</ol>`).join(''), era = -1; const bound = ERAS.map(e => e[1]);
      for (const e of EV) { if (shield && e.rel >= srcIdx.dd) continue; const i = bound.filter(b => b <= e.x + .001).length - 1; if (i !== era) { out += `${era >= 0 ? '</ol>' : ''}<h4>${ERAS[i][0]}</h4><ol>`; era = i; } out += `<li><b>${esc(e.title)}</b> <span><i>${esc(name(e))}</i>${stop}${esc(e.d)}${stop}${esc(S[e.s].short)}${stop.trim()}</span>${gap}${esc(e.text)}</li>`; }
      out += '</ol>' + B.filter(b => !shield || b.rel < srcIdx.dd).map(b => `<h4>Branches: ${esc(b.label)}, <i>${esc(D.sources[b.src][0])}</i></h4><p>${esc(b.text)}</p><ol>${b.rows.map(w => `<li><b>${esc(w[0])}</b> <span>${w[1] && !w[0].includes(w[1]) ? esc(w[1]) + stop : ''}${tr(RKIND[w[2]])}${stop.trim()}</span>${gap}${esc(w[3])}</li>`).join('')}</ol>`).join('');
      listEl.querySelector('div').innerHTML = out + (shield ? '<p>The events of <i>Avengers: Doomsday</i> are left out until you reveal them in the timeline.</p>' : '');
    }
    if (listEl) listEl.addEventListener('toggle', buildList);
    const credEl = document.querySelector('.mt-credits > div');
    if (credEl) setTimeout(() => {
      const by = {}; for (const [v, o] of Object.entries(D.videos)) (by[o[2]] = by[o[2]] || []).push([v, o]);
      credEl.innerHTML = '<ul>' + SRC.filter(k => by[k]).map(k => `<li><b>${esc(D.sources[k][0])}</b>${stop}${by[k].map(([v, o]) => `<a href="https://www.youtube.com/watch?v=${v}" rel="noopener">${esc(o[0])}</a>${cn ? `（${esc(o[1])}）` : ` (${esc(o[1])})`}`).join(cn ? '；' : '; ')}${stop.trim()}</li>`).join('') + '</ul>';
    }, 0);

    function fetchWords() { if (asked) return; asked = 1; load(fig.dataset.text).then(T => {
      texts = 1; bitmaps.clear(); EV.forEach(e => { e.text = T.e[e.id]; e.dc = null; }); D.strands.forEach(s => { [s.text, s.why, s.how] = T.s[s.id]; });
      B.forEach(b => { b.text = T.g[b.id][0]; b.rows.forEach((w, i) => w[3] = T.g[b.id][i + 1]); }); for (const k in T.p) P[k][4] = T.p[k]; for (const k in T.f) D.facts[k][2] = T.f[k];
      TALES.forEach(q => { [q.text, ...q.why] = T.t[q.id]; }); CH.forEach(c => c.p = T.c[c.id]);
      if (!panel.hidden && again) { if (stage.classList.contains('read')) { const k = spot(); if (k) openStory(k, 1); else { const y = panel.querySelector('.mt-scroll').scrollTop; again(); panel.querySelector('.mt-scroll').scrollTop = y; } } else { const y = panel.querySelector('.mt-scroll').scrollTop; again(); panel.querySelector('.mt-scroll').scrollTop = y; } } if (!lib.hidden) drawLib(); buildList(); relayout = true; kick();
    }).catch(e => { console.error(e); WAIT = 'The description did not load. Reload the page to try again.'; EV.concat(B, TALES).forEach(q => q.text = WAIT); B.forEach(b => b.rows.forEach(w => w[3] = WAIT)); if (!lib.hidden) drawLib(); if (!panel.hidden && again) again(); if (listEl && listEl.open) listEl.querySelector('div').textContent = 'The descriptions did not load. Reload the page to try again.'; }); }
    for (const t of ['pointerover', 'pointerdown', 'focusin']) stage.addEventListener(t, fetchWords, { once: true, passive: true });

    /* -------------------------------------------------------------- start */
    setTold(st.told, true); D.strands.forEach(s => { s.seen = s.tx.slice(); s.glow = s.tg; });
    new ResizeObserver(size).observe(stage); size();
    st.tz = st.z = small ? 7 : fitZ(); st.tx = st.x = small ? (E.ny12 || E.snap).x + 14 : fitX(); if (st.grow < 1) EV.forEach(e => e.a = 0);
    { const g0 = st.grow; openStory(''); st.grow = g0; st.z = st.tz; st.x = st.tx = clamp(st.tx, minX(), maxX()); sh = side() / 2; CX = W / 2 - sh; }     // the list of chapters is open from the start
    // Measure the first cards a few at a time, then draw.
    const top0 = st.tz < 11 ? 1 : st.tz < 26 ? 2 : 3;
    window.inTurns(EV.filter(e => e.i <= top0 && isTold(e)), e => dims(e, far() ? 1 : 0)).then(() =>
      new IntersectionObserver(en => { vis = en[en.length - 1].isIntersecting; if (vis) kick(); }, { rootMargin: '80px' }).observe(stage));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
    fig.mt = { st, E, S, D, B, WORLDS, openGroup, select, openStory, follow, view, setTold, reveal, library, openTitle, openTale, TALES, CROSS, hits: () => hits };
  }
})();
