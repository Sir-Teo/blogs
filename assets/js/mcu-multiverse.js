/* =========================================================================
   MCU Multiverse Atlas — Unified 4-Mode Interactive Observatory
   Zero dependencies. 60fps high-DPI canvas with spring-morphed layouts,
   collision-free AABB labels, live minimap radar, animated Play Saga tour,
   omni-search fly-to camera, dual Cosmos/Paper themes, and 3-tab dossier deck.
   ========================================================================= */
(function () {
  'use strict';

  var TIERS = {
    0: { label: 'Nexus', full: 'Extratemporal Nexus', css: '--a-t0' },
    1: { label: 'Tier 1', full: 'Sacred Timeline (Earth-616)', css: '--a-t1' },
    2: { label: 'Tier 2', full: 'Official Multiverse', css: '--a-t2' },
    3: { label: 'Tier 3', full: 'Legacy Marvel TV', css: '--a-t3' },
    4: { label: 'Tier 4', full: 'Parallel / Non-Canon', css: '--a-t4' }
  };

  var EDGE_COL = {
    collapse: '#f43f5e',
    incursion: '#f59e0b',
    time_heist: '#3b82f6',
    spell: '#a78bfa',
    tva: '#10b981',
    anchor: '#38bdf8',
    canon_bridge: '#94a3b8',
    spin_off: '#64748b'
  };

  var EPOCHS = [
    { id: 1, name: 'Infinity Saga', span: '2008–2019' },
    { id: 2, name: 'TVA & Breaches', span: '2021–2023' },
    { id: 3, name: 'Yggdrasil & Void', span: '2024–2025' },
    { id: 4, name: 'Doomsday Collapse', span: 'Dec 18, 2026' },
    { id: 5, name: 'Full Archive', span: 'All 20 Branches' }
  ];

  var MODES = [
    { id: 'tree', label: '1. Yggdrasil Tree', eyebrow: 'Yggdrasil Multiverse Tree', desc: '34 realities, 38 bridges, and 148 orbiting stories. Zoom past 1.1× to bloom every title.' },
    { id: 'timewarp', label: '2. Time-Warp', eyebrow: 'Dual-Axis Chronology', desc: 'Release Year (X) vs. Piecewise In-Universe Year (Y) with curved Time-Jump arcs.' },
    { id: 'orbit', label: '3. 20-Branch Orbit', eyebrow: '20-Branch Constellation', desc: 'All 20 dossiers sized by depth (224k words) wired by 45 crossover chords.' },
    { id: 'fates', label: '4. Artifacts & Fates', eyebrow: 'Custody & Survival Web', desc: '16 MacGuffins inside 37 post-Doomsday character fates. Click any node to trace links.' }
  ];

  var FATE_GROUPS = [
    { key: 'alive', label: 'Active / Ruling', color: '#10b981' },
    { key: 'dead', label: 'Killed', color: '#f43f5e' },
    { key: 'stasis', label: 'Stasis Vault', color: '#f59e0b' },
    { key: 'imprisoned', label: 'Detained / Exiled', color: '#3b82f6' },
    { key: 'memory_wiped', label: 'Memory-Wiped', color: '#c084fc' },
    { key: 'variant', label: 'Earth-1438 Variant', color: '#38bdf8' },
    { key: 'unknown', label: 'Unknown / Unclear', color: '#94a3b8' }
  ];

  var TIME_ERAS = [
    { id: 'all', label: 'All Eras', cx: 0.50, cy: 0.50, z: 1.0 },
    { id: 'ancient', label: 'Ancient & WWII', cx: 0.44, cy: 0.78, z: 1.55 },
    { id: 'infinity', label: 'Infinity (08–19)', cx: 0.49, cy: 0.36, z: 1.85 },
    { id: 'multiverse', label: 'Multiverse (21–26)', cx: 0.76, cy: 0.25, z: 1.9 },
    { id: 'slate', label: '2027–29 Slate', cx: 0.87, cy: 0.14, z: 2.15 }
  ];

  var atlasCtrl = null;

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = v;
        else if (k === 'html') n.innerHTML = v;
        else if (k.indexOf('on') === 0 && typeof v === 'function') n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? '' : String(v));
      });
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach(function (c) {
        if (c === null || c === undefined || c === false) return;
        n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
    }
    return n;
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
  }

  function fmt(n) {
    return Number(n).toLocaleString('en-US');
  }

  function warpY(yr) {
    if (yr <= -1000) return 0.90;
    if (yr < 1920) return 0.84 - ((yr + 1000) / 2920) * 0.08;
    if (yr < 2005) return 0.76 - ((yr - 1920) / 85) * 0.24;
    return 0.52 - Math.min(1, Math.max(0, (yr - 2005) / 26)) * 0.45;
  }

  function releaseX(yr) {
    return 0.07 + ((yr - 1994) / (2030 - 1994)) * 0.86;
  }

  function mountAtlas(fig, data) {
    fig.innerHTML = '';
    fig.setAttribute('data-atlas-theme', 'cosmos');

    // Lookups
    var realitiesById = {};
    data.realities.forEach(function (r) { realitiesById[r.id] = r; });
    var storiesById = {};
    data.stories.forEach(function (s) { storiesById[s.id] = s; });
    var branchesById = {};
    data.branches.forEach(function (b) { branchesById[b.id] = b; });
    var artifactsById = {};
    data.artifacts.forEach(function (a) { artifactsById[a.id] = a; });
    var charsById = {};
    data.characters.forEach(function (c) { charsById[c.id] = c; });

    // Precompute ambient starfield (normalized)
    var stars = [];
    for (var si = 0; si < 150; si++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.5 + Math.random() * 1.4,
        p: Math.random() * Math.PI * 2,
        a: 0.2 + Math.random() * 0.55
      });
    }

    // Unified animated node pool
    var nodes = [];
    var nodeMap = {};

    function addNode(item) {
      item.x = 0.5; item.y = 0.5; item.tx = 0.5; item.ty = 0.5;
      item.r = 6; item.tr = 6; item.alpha = 0; item.talpha = 0;
      nodes.push(item);
      nodeMap[item.uid] = item;
    }

    data.realities.forEach(function (r) {
      addNode({
        uid: 'r:' + r.id, kind: 'reality', raw: r, id: r.id,
        label: r.short, fullLabel: r.label, tier: r.tier,
        epoch: r.epoch, status: r.status, branchId: r.branchId
      });
    });

    data.stories.forEach(function (s) {
      var par = realitiesById[s.realityId];
      addNode({
        uid: 's:' + s.id, kind: 'story', raw: s, id: s.id,
        label: s.title.replace(/^Avengers: /, '').replace(/^Spider-Man: /, 'SM: ').replace(/^Marvel's /, '').replace(/^Captain America: /, 'Cap: ').replace(/^Guardians of the Galaxy/, 'GotG'),
        fullLabel: s.title, tier: s.canonTier,
        epoch: s.status === 'Upcoming' ? 5 : (par ? par.epoch : 1),
        status: s.status, branchId: s.branch, realityId: s.realityId
      });
    });

    data.branches.forEach(function (b) {
      addNode({
        uid: 'b:' + b.id, kind: 'branch', raw: b, id: String(b.id),
        label: String(b.id).padStart(2, '0') + ' ' + b.short,
        fullLabel: 'Branch ' + String(b.id).padStart(2, '0') + ' · ' + b.title,
        tier: b.canonTierNum, epoch: 1, status: 'active', branchId: b.id
      });
    });

    data.artifacts.forEach(function (a) {
      addNode({
        uid: 'a:' + a.id, kind: 'artifact', raw: a, id: a.id,
        label: a.name.replace(/ \(.*\)$/, '').replace('Universal Power Inhibitor', 'Power Inhibitor').replace('Earth-616 Symbiote Droplet', '616 Symbiote').replace('Kang Helmet & Rama-Tut Staff', 'Kang Trophies').replace('Darkhold & Book of Vishanti', 'Darkhold / Vishanti').replace('Mjolnir & Stormbreaker', 'Mjolnir / Stormbr.').replace('Jocasta Core Data Drive', 'Jocasta Drive'), fullLabel: a.name,
        tier: a.category === 'Infinity Stone' ? 0 : (a.status === 'stolen' || a.status === 'weaponized' ? 3 : 2),
        epoch: 1, status: a.status
      });
    });

    data.characters.forEach(function (c) {
      addNode({
        uid: 'c:' + c.id, kind: 'char', raw: c, id: c.id,
        label: c.name.replace(/ \(.*\)$/, ''), fullLabel: c.name + ' (' + c.alias + ')',
        tier: c.status === 'dead' ? 0 : (c.status === 'alive' ? 2 : 1),
        epoch: 1, status: c.status
      });
    });

    // Build orbiting offsets around parent reality & branch so stars look organic
    var realityChildren = {};
    var branchChildren = {};
    data.stories.forEach(function (s) {
      (realityChildren[s.realityId] = realityChildren[s.realityId] || []).push(s.id);
      (branchChildren[s.branch] = branchChildren[s.branch] || []).push(s.id);
    });

    // State
    var state = {
      mode: 'tree',
      epoch: 4,
      tierFilter: 'all',
      auditOnly: false,
      showStories: true,
      showLabels: true,
      theme: 'cosmos',
      drawerOpen: true,
      drawerTab: 'dossier',
      exploreKind: 'stories',
      exploreQuery: '',
      auditTab: 'diffs',
      auditCluster: 'c2',
      auditMetric: 'words',
      selectedUid: 'r:battleworld',
      hoverUid: null,
      playing: false,
      replayStep: -1,
      fullscreen: false,
      visible: true,
      eraActive: 'all'
    };

    var cam = { x: 0.5, y: 0.46, zoom: 1.0 };
    var targetCam = { x: 0.5, y: 0.46, zoom: 1.0 };
    var cw = 900, ch = 660;
    var mmW = 148, mmH = 94;
    var playTimer = null;
    var replayTimer = null;

    // ------------------------------------------------------------- DOM shell
    var shell = el('div', { class: 'mcu-shell' });

    // Top HUD
    var modeTabs = el('div', { class: 'mcu-mode-tabs', role: 'group', 'aria-label': 'Atlas view modes' });
    MODES.forEach(function (m) {
      modeTabs.appendChild(el('button', {
        type: 'button', 'data-mode': m.id,
        'aria-pressed': String(m.id === state.mode),
        text: m.label,
        onclick: function () { setMode(m.id, true); }
      }));
    });

    var omniInput = el('input', {
      type: 'search', placeholder: 'Fly to Earth, film, hero, artifact…',
      'aria-label': 'Search all MCU entities'
    });
    var omniDrop = el('div', { class: 'mcu-omni-drop', hidden: true });
    var omniBox = el('div', { class: 'mcu-omni' }, [omniInput, omniDrop]);

    var themeBtn = el('button', {
      type: 'button', class: 'mcu-icon-btn', text: 'Paper',
      title: 'Switch Observatory / Paper theme',
      onclick: function () {
        state.theme = state.theme === 'cosmos' ? 'paper' : 'cosmos';
        fig.setAttribute('data-atlas-theme', state.theme);
        themeBtn.textContent = state.theme === 'cosmos' ? 'Paper' : 'Cosmos';
      }
    });

    var drawerBtn = el('button', {
      type: 'button', class: 'mcu-icon-btn', 'aria-pressed': 'true', text: 'Drawer',
      onclick: function () {
        state.drawerOpen = !state.drawerOpen;
        workspace.classList.toggle('drawer-closed', !state.drawerOpen);
        drawerBtn.setAttribute('aria-pressed', String(state.drawerOpen));
        setTimeout(resize, 30);
      }
    });

    var fsBtn = el('button', {
      type: 'button', class: 'mcu-icon-btn', 'aria-pressed': 'false', text: 'Fullscreen',
      onclick: function () { toggleFullscreen(); }
    });

    var hud = el('div', { class: 'mcu-hud' }, [
      el('div', { class: 'mcu-brand' }, [
        el('span', { class: 'mcu-brand-dot' }),
        el('strong', { text: 'MCU Multiverse Atlas' }),
        el('span', { text: 'Dec 19, 2026' })
      ]),
      modeTabs,
      el('span', { class: 'mcu-grow' }),
      omniBox,
      el('div', { class: 'mcu-hud-actions' }, [themeBtn, drawerBtn, fsBtn])
    ]);

    // Filter subbar
    var tierPills = el('div', { class: 'mcu-pills' });
    [
      { id: 'all', l: 'All Tiers' },
      { id: '0', l: 'Nexus', c: 'var(--a-t0)' },
      { id: '1', l: '616', c: 'var(--a-t1)' },
      { id: '2', l: 'Multiverse', c: 'var(--a-t2)' },
      { id: '3', l: 'Legacy TV', c: 'var(--a-t3)' },
      { id: '4', l: 'Parallel', c: 'var(--a-t4)' }
    ].forEach(function (t) {
      tierPills.appendChild(el('button', {
        type: 'button', class: 'mcu-pill', 'data-tier': t.id,
        'aria-pressed': String(t.id === state.tierFilter),
        onclick: function () {
          state.tierFilter = t.id;
          syncSubbar();
          computeTargets();
        }
      }, [t.c ? el('span', { class: 'dot', style: 'background:' + t.c }) : null, t.l]));
    });

    var storiesToggle = el('button', {
      type: 'button', class: 'mcu-pill', 'aria-pressed': 'true', text: 'Story Stars (148)',
      onclick: function () { state.showStories = !state.showStories; syncSubbar(); computeTargets(); }
    });
    var auditToggle = el('button', {
      type: 'button', class: 'mcu-pill', 'aria-pressed': 'false', text: 'Audit-Fixed Only',
      onclick: function () { state.auditOnly = !state.auditOnly; syncSubbar(); computeTargets(); }
    });
    var labelsToggle = el('button', {
      type: 'button', class: 'mcu-pill', 'aria-pressed': 'true', text: 'Labels',
      onclick: function () { state.showLabels = !state.showLabels; syncSubbar(); }
    });

    var subbar = el('div', { class: 'mcu-subbar' }, [
      tierPills,
      el('span', { class: 'mcu-grow' }),
      storiesToggle, auditToggle, labelsToggle
    ]);

    // Stage + canvas
    var stage = el('div', { class: 'mcu-stage' });
    var canvas = el('canvas', { class: 'mcu-main-canvas' });
    var tip = el('div', { class: 'mcu-tip' });

    var modeBanner = el('div', { class: 'mcu-mode-banner' }, [
      el('div', { class: 'eyebrow', text: MODES[0].eyebrow }),
      el('div', { class: 'desc', text: MODES[0].desc })
    ]);

    var eraFloat = el('div', { class: 'mcu-era-float', hidden: true });
    TIME_ERAS.forEach(function (er) {
      eraFloat.appendChild(el('button', {
        type: 'button', class: 'mcu-pill', 'data-era': er.id,
        'aria-pressed': String(er.id === state.eraActive),
        text: er.label,
        onclick: function () {
          state.eraActive = er.id;
          targetCam.x = er.cx; targetCam.y = er.cy; targetCam.zoom = er.z;
          syncEraFloat();
        }
      }));
    });

    var zoomBtns = el('div', { class: 'mcu-stage-controls' }, [
      el('button', { type: 'button', class: 'mcu-zoom-btn', 'aria-label': 'Zoom in', text: '+', onclick: function () { targetCam.zoom = Math.min(4.0, targetCam.zoom * 1.32); } }),
      el('button', { type: 'button', class: 'mcu-zoom-btn', 'aria-label': 'Zoom out', text: '−', onclick: function () { targetCam.zoom = Math.max(0.55, targetCam.zoom / 1.32); } }),
      el('button', { type: 'button', class: 'mcu-zoom-btn', 'aria-label': 'Fit view', title: 'Reset / Fit view', text: '⌖', onclick: function () { resetCam(); } })
    ]);

    var legend = el('div', { class: 'mcu-legend' });
    var minimapCanvas = el('canvas');
    var minimapWrap = el('div', { class: 'mcu-minimap-wrap' }, minimapCanvas);

    stage.appendChild(canvas);
    stage.appendChild(modeBanner);
    stage.appendChild(eraFloat);
    stage.appendChild(zoomBtns);
    stage.appendChild(legend);
    stage.appendChild(minimapWrap);
    stage.appendChild(tip);

    // Inspector drawer
    var drawerTabs = el('div', { class: 'mcu-drawer-tabs' }, [
      el('button', { type: 'button', 'data-tab': 'dossier', 'aria-pressed': 'true', text: 'Dossier', onclick: function () { state.drawerTab = 'dossier'; renderDrawer(); } }),
      el('button', { type: 'button', 'data-tab': 'explore', 'aria-pressed': 'false', text: 'Explore (255)', onclick: function () { state.drawerTab = 'explore'; renderDrawer(); } }),
      el('button', { type: 'button', 'data-tab': 'audit', 'aria-pressed': 'false', text: 'Audit (' + data.meta.correctionsTotal + ')', onclick: function () { state.drawerTab = 'audit'; renderDrawer(); } })
    ]);
    var drawerScroll = el('div', { class: 'mcu-drawer-scroll' });
    var drawer = el('aside', { class: 'mcu-drawer', 'aria-label': 'Atlas inspector drawer' }, [drawerTabs, drawerScroll]);

    var workspace = el('div', { class: 'mcu-workspace' }, [stage, drawer]);

    // Bottom Epoch Scrubber
    var playBtn = el('button', {
      type: 'button', class: 'mcu-play-btn', text: '▶ Play Saga',
      onclick: function () { togglePlay(); }
    });
    var epochBar = el('div', { class: 'mcu-epochs' });
    EPOCHS.forEach(function (ep) {
      epochBar.appendChild(el('button', {
        type: 'button', class: 'mcu-epoch-btn', 'data-epoch': String(ep.id),
        'aria-pressed': String(ep.id === state.epoch),
        onclick: function () {
          stopPlay();
          state.epoch = ep.id;
          if (state.mode !== 'tree') setMode('tree', false);
          syncEpochs();
          computeTargets();
          if (state.drawerTab === 'dossier') renderDrawer();
        }
      }, [el('strong', { text: ep.id + '. ' + ep.name }), el('span', { text: ep.span })]));
    });

    var telemetry = el('div', {
      class: 'mcu-telemetry',
      html: '<b>' + data.meta.agents + '</b> agents · <b>' + data.meta.storiesCurated + '</b> titles · <b>' + fmt(data.meta.unabridgedWords) + '</b> w · <b>' + data.meta.correctionsTotal + '</b> fixes'
    });

    var scrubber = el('div', { class: 'mcu-scrubber' }, [playBtn, epochBar, telemetry]);

    var caption = el('figcaption', {
      html: 'Unified MCU Multiverse Observatory built on 189.9 KB of verified data through December 19, 2026: 34 realities, 38 reality bridges, 148 individual stories, 89 narrative filaments, 20 research branches, 16 artifact custody chains, 37 post-<em>Doomsday</em> character fates, and 107 audit corrections. Drag to pan, scroll or click +/− to zoom, switch the 4 modes above, or press Fullscreen.'
    });

    shell.appendChild(hud);
    shell.appendChild(subbar);
    shell.appendChild(workspace);
    shell.appendChild(scrubber);
    fig.appendChild(shell);
    fig.appendChild(caption);
    fig.classList.add('ready');

    // --------------------------------------------------------- layout engine
    function resetCam() {
      if (state.mode === 'timewarp') { targetCam.x = 0.50; targetCam.y = 0.49; targetCam.zoom = 1.0; }
      else if (state.mode === 'orbit') { targetCam.x = 0.50; targetCam.y = 0.50; targetCam.zoom = 0.96; }
      else if (state.mode === 'fates') { targetCam.x = 0.50; targetCam.y = 0.50; targetCam.zoom = 0.96; }
      else { targetCam.x = 0.50; targetCam.y = 0.48; targetCam.zoom = 1.0; }
    }

    function computeTargets() {
      var mode = state.mode;
      nodes.forEach(function (n) { n.talpha = 0; n.tr = 3; });

      var tierPass = function (n) {
        if (state.tierFilter !== 'all' && String(n.tier) !== state.tierFilter) return false;
        if (state.auditOnly) {
          if (n.kind === 'story') return Boolean(n.raw.auditNote);
          if (n.kind === 'reality') return n.id === 'earth-1127' || n.id === 'earth-616' || n.id === 'battleworld' || n.id === 'earth-688' || n.id === 'earth-828' || n.id === 'agent-carter';
        }
        return true;
      };

      if (mode === 'tree') {
        data.realities.forEach(function (r) {
          var n = nodeMap['r:' + r.id];
          n.tx = r.x; n.ty = r.y;
          n.tr = (r.id === 'earth-616' || r.id === 'battleworld' || r.id === 'yggdrasil') ? 13
            : (r.id === 'earth-828' || r.id === 'earth-10005' || r.id === 'tva' || r.id === 'void') ? 10
            : (r.id === 'earth-1127' || r.id === 'earth-1438' || r.id === 'earth-838') ? 8.5 : 7;
          var visEp = state.epoch === 5 || r.epoch <= state.epoch;
          n.talpha = visEp ? (tierPass(n) ? 1 : 0.16) : 0.05;
        });

        data.stories.forEach(function (s) {
          var n = nodeMap['s:' + s.id];
          var par = realitiesById[s.realityId];
          var list = realityChildren[s.realityId] || [s.id];
          var idx = list.indexOf(s.id);
          var total = list.length;
          var angle = (idx / total) * Math.PI * 2 + hash(s.id) * 0.45;
          var ringR = total > 24 ? (0.044 + (idx % 3) * 0.022) : total > 10 ? (0.036 + (idx % 2) * 0.017) : 0.028;
          // Aspect-friendly oval around parent hub
          n.tx = Math.max(0.03, Math.min(0.97, par.x + Math.cos(angle) * ringR));
          n.ty = Math.max(0.04, Math.min(0.96, par.y + Math.sin(angle) * ringR * 1.18));
          n.tr = s.medium === 'Film' ? 3.8 : 2.8;
          var visEp = state.epoch === 5 || n.epoch <= state.epoch;
          n.talpha = (state.showStories && visEp) ? (tierPass(n) ? (s.status === 'Canceled' ? 0.35 : 0.88) : 0.10) : 0;
        });
      } else if (mode === 'timewarp') {
        data.stories.forEach(function (s) {
          var n = nodeMap['s:' + s.id];
          var jitter = (hash(s.id) - 0.5) * 0.012;
          n.tx = Math.max(0.05, Math.min(0.95, releaseX(s.releaseYear) + jitter));
          n.ty = Math.max(0.05, Math.min(0.94, warpY(s.inUniverseYear) + jitter));
          n.tr = s.medium === 'Film' ? 5.6 : s.status === 'Upcoming' ? 4.8 : 4.1;
          n.talpha = tierPass(n) ? (s.status === 'Canceled' ? 0.35 : 0.94) : 0.10;
        });
      } else if (mode === 'orbit') {
        var cx = 0.50, cy = 0.50, ring = 0.31;
        data.branches.forEach(function (b, idx) {
          var n = nodeMap['b:' + b.id];
          var ang = (idx / data.branches.length) * Math.PI * 2 - Math.PI / 2;
          n.tx = cx + Math.cos(ang) * ring * 0.96;
          n.ty = cy + Math.sin(ang) * ring * 1.04;
          n.tr = 7.5 + Math.sqrt(b.words / 22000) * 9.5;
          n.talpha = tierPass(n) ? 1 : 0.18;
        });
        data.stories.forEach(function (s) {
          var n = nodeMap['s:' + s.id];
          var brIdx = s.branch - 1;
          var angBase = (brIdx / data.branches.length) * Math.PI * 2 - Math.PI / 2;
          var list = branchChildren[s.branch] || [s.id];
          var j = list.indexOf(s.id);
          var spread = list.length > 1 ? ((j / (list.length - 1)) - 0.5) * 0.22 : 0;
          var dist = 0.39 + (j % 3) * 0.032;
          n.tx = Math.max(0.04, Math.min(0.96, cx + Math.cos(angBase + spread) * dist * 0.96));
          n.ty = Math.max(0.05, Math.min(0.95, cy + Math.sin(angBase + spread) * dist * 1.04));
          n.tr = 3.0;
          n.talpha = state.showStories ? (tierPass(n) ? 0.85 : 0.10) : 0;
        });
      } else if (mode === 'fates') {
        var fcx = 0.50, fcy = 0.50;
        data.artifacts.forEach(function (a, i) {
          var n = nodeMap['a:' + a.id];
          var ang = (i / data.artifacts.length) * Math.PI * 2 - Math.PI / 2;
          n.tx = fcx + Math.cos(ang) * 0.155;
          n.ty = fcy + Math.sin(ang) * 0.195;
          n.tr = 8.2;
          n.talpha = 1;
        });
        // Group characters cleanly by fate sector on outer ring
        var grouped = {};
        FATE_GROUPS.forEach(function (g) { grouped[g.key] = []; });
        data.characters.forEach(function (c) {
          (grouped[c.status] = grouped[c.status] || []).push(c);
        });
        var placed = 0;
        var totalC = data.characters.length;
        FATE_GROUPS.forEach(function (g) {
          var arr = grouped[g.key] || [];
          arr.forEach(function (c, k) {
            var n = nodeMap['c:' + c.id];
            var ang = (placed / totalC) * Math.PI * 2 - Math.PI / 2;
            var radX = 0.35 + (k % 2) * 0.055;
            var radY = 0.38 + (k % 2) * 0.048;
            n.tx = Math.max(0.05, Math.min(0.95, fcx + Math.cos(ang) * radX));
            n.ty = Math.max(0.06, Math.min(0.94, fcy + Math.sin(ang) * radY));
            n.tr = (c.id === 'doom' || c.id === 'steve' || c.id === 'loki' || c.id === 'wanda' || c.id === 'tony-1438') ? 9.5 : 6.8;
            n.talpha = 1;
            placed++;
          });
        });
      }
    }

    // Snap initial positions
    computeTargets();
    nodes.forEach(function (n) { n.x = n.tx; n.y = n.ty; n.r = n.tr; n.alpha = n.talpha; });

    function updateLegend() {
      legend.innerHTML = '';
      var items = state.mode === 'fates'
        ? FATE_GROUPS.map(function (g) { return [g.color, g.label]; })
        : [
            ['var(--a-t0)', 'Nexus'],
            ['var(--a-t1)', '616'],
            ['var(--a-t2)', 'Multiverse'],
            ['var(--a-t3)', 'Legacy TV'],
            ['var(--a-danger)', 'Destroyed'],
            ['var(--a-battle)', 'Battleworld']
          ];
      items.forEach(function (p) {
        legend.appendChild(el('span', {}, [el('i', { style: 'background:' + p[0] }), p[1]]));
      });
    }

    function syncSubbar() {
      tierPills.querySelectorAll('button[data-tier]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-tier') === state.tierFilter));
      });
      storiesToggle.setAttribute('aria-pressed', String(state.showStories));
      auditToggle.setAttribute('aria-pressed', String(state.auditOnly));
      labelsToggle.setAttribute('aria-pressed', String(state.showLabels));
    }

    function syncEpochs() {
      epochBar.querySelectorAll('button[data-epoch]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-epoch')) === state.epoch));
      });
    }

    function syncEraFloat() {
      eraFloat.querySelectorAll('button[data-era]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-era') === state.eraActive));
      });
    }

    function setMode(modeId, doReset) {
      state.mode = modeId;
      modeTabs.querySelectorAll('button[data-mode]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === modeId));
      });
      var m = MODES.filter(function (x) { return x.id === modeId; })[0];
      if (m) {
        modeBanner.querySelector('.eyebrow').textContent = m.eyebrow;
        modeBanner.querySelector('.desc').textContent = m.desc;
      }
      eraFloat.hidden = (modeId !== 'timewarp');
      // Default selection when changing modes so inspector is immediately relevant
      if (modeId === 'orbit' && state.selectedUid.indexOf('b:') !== 0) state.selectedUid = 'b:7';
      if (modeId === 'fates' && state.selectedUid.indexOf('a:') !== 0 && state.selectedUid.indexOf('c:') !== 0) state.selectedUid = 'a:world-heart';
      if (modeId === 'timewarp' && state.selectedUid.indexOf('s:') !== 0) state.selectedUid = 's:doomsday';
      if (modeId === 'tree' && state.selectedUid.indexOf('r:') !== 0 && state.selectedUid.indexOf('s:') !== 0) state.selectedUid = 'r:battleworld';
      updateLegend();
      computeTargets();
      if (doReset) resetCam();
      renderDrawer();
    }

    function flyTo(uid, zoom) {
      var n = nodeMap[uid];
      if (!n) return;
      state.selectedUid = uid;
      targetCam.x = n.tx;
      targetCam.y = n.ty;
      targetCam.zoom = zoom || Math.max(targetCam.zoom, 1.55);
      renderDrawer();
    }

    function togglePlay() {
      if (state.playing) { stopPlay(); return; }
      state.playing = true;
      playBtn.textContent = '⏸ Pause';
      if (state.mode !== 'tree') setMode('tree', true);
      state.epoch = 1;
      syncEpochs(); computeTargets();
      playTimer = setInterval(function () {
        state.epoch = state.epoch >= 5 ? 1 : state.epoch + 1;
        if (state.epoch === 4) state.selectedUid = 'r:battleworld';
        else if (state.epoch === 3) state.selectedUid = 'r:yggdrasil';
        else if (state.epoch === 2) state.selectedUid = 'r:tva';
        else if (state.epoch === 1) state.selectedUid = 'r:earth-616';
        syncEpochs(); computeTargets();
        if (state.drawerTab === 'dossier') renderDrawer();
      }, 3200);
    }

    function stopPlay() {
      state.playing = false;
      playBtn.textContent = '▶ Play Saga';
      clearInterval(playTimer);
      playTimer = null;
    }

    function toggleFullscreen() {
      state.fullscreen = !state.fullscreen;
      fig.classList.toggle('is-fullscreen', state.fullscreen);
      fsBtn.setAttribute('aria-pressed', String(state.fullscreen));
      fsBtn.textContent = state.fullscreen ? 'Exit' : 'Fullscreen';
      document.body.style.overflow = state.fullscreen ? 'hidden' : '';
      setTimeout(resize, 40);
    }

    // ----------------------------------------------------------- omni search
    var omniIndex = [];
    data.realities.forEach(function (r) { omniIndex.push({ uid: 'r:' + r.id, mode: 'tree', name: r.label, kind: 'Reality', q: (r.label + ' ' + r.titles).toLowerCase() }); });
    data.stories.forEach(function (s) { omniIndex.push({ uid: 's:' + s.id, mode: 'timewarp', name: s.title, kind: s.medium, q: (s.title + ' ' + s.earth + ' ' + s.summary).toLowerCase() }); });
    data.characters.forEach(function (c) { omniIndex.push({ uid: 'c:' + c.id, mode: 'fates', name: c.name, kind: 'Character', q: (c.name + ' ' + c.alias + ' ' + c.earth).toLowerCase() }); });
    data.artifacts.forEach(function (a) { omniIndex.push({ uid: 'a:' + a.id, mode: 'fates', name: a.name, kind: 'Artifact', q: (a.name + ' ' + a.origin).toLowerCase() }); });
    data.branches.forEach(function (b) { omniIndex.push({ uid: 'b:' + b.id, mode: 'orbit', name: String(b.id).padStart(2, '0') + ' · ' + b.short, kind: 'Branch', q: (b.title + ' ' + b.summary).toLowerCase() }); });

    omniInput.addEventListener('input', function () {
      var q = omniInput.value.trim().toLowerCase();
      if (!q) { omniDrop.hidden = true; return; }
      var hits = omniIndex.filter(function (x) { return x.name.toLowerCase().indexOf(q) !== -1 || x.q.indexOf(q) !== -1; }).slice(0, 12);
      omniDrop.innerHTML = '';
      if (!hits.length) {
        omniDrop.appendChild(el('button', { type: 'button', text: 'No matching entities', onclick: function () { omniDrop.hidden = true; } }));
      } else {
        hits.forEach(function (h) {
          omniDrop.appendChild(el('button', {
            type: 'button',
            onclick: function () {
              omniDrop.hidden = true;
              omniInput.value = h.name;
              if (h.mode === 'tree' && state.mode !== 'tree') setMode('tree', false);
              else if (h.mode === 'fates' && state.mode !== 'fates') setMode('fates', false);
              else if (h.mode === 'orbit' && state.mode !== 'orbit') setMode('orbit', false);
              else if (h.mode === 'timewarp' && state.mode !== 'timewarp' && state.mode !== 'tree') setMode('timewarp', false);
              if (h.uid.indexOf('r:') === 0) {
                var rr = realitiesById[h.uid.slice(2)];
                if (rr && rr.epoch > state.epoch) { state.epoch = rr.epoch; syncEpochs(); }
              }
              computeTargets();
              state.drawerTab = 'dossier';
              flyTo(h.uid, h.uid.indexOf('s:') === 0 ? 1.85 : 1.55);
            }
          }, [el('span', { text: h.name }), el('span', { class: 'kind', text: h.kind })]));
        });
      }
      omniDrop.hidden = false;
    });

    omniInput.addEventListener('blur', function () { setTimeout(function () { omniDrop.hidden = true; }, 180); });

    // --------------------------------------------------------- drawer render
    function renderDrawer() {
      drawerTabs.querySelectorAll('button[data-tab]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-tab') === state.drawerTab));
      });
      drawerScroll.innerHTML = '';

      if (state.drawerTab === 'dossier') renderDossier();
      else if (state.drawerTab === 'explore') renderExplore();
      else renderAudit();
    }

    function renderDossier() {
      clearInterval(replayTimer);
      var n = nodeMap[state.selectedUid] || nodeMap['r:battleworld'];
      if (!n) return;
      var raw = n.raw;

      if (n.kind === 'reality') {
        var stCls = raw.status === 'destroyed' ? 'danger' : raw.status === 'battleworld' ? 'battle' : raw.status === 'compromised' ? 'warn' : 't2';
        drawerScroll.appendChild(el('h4', { text: raw.label }));
        drawerScroll.appendChild(el('div', { class: 'mcu-badges' }, [
          el('span', { class: 'mcu-badge t' + raw.tier, text: TIERS[raw.tier].label }),
          el('span', { class: 'mcu-badge ' + stCls, text: raw.status }),
          el('span', { class: 'mcu-badge', text: raw.provenance })
        ]));
        drawerScroll.appendChild(el('p', { text: raw.summary }));
        drawerScroll.appendChild(el('p', { html: '<strong>Key titles:</strong> ' + raw.titles }));

        var inE = data.edges.filter(function (e) { return e.to === raw.id; });
        var outE = data.edges.filter(function (e) { return e.from === raw.id; });
        if (inE.length || outE.length) {
          drawerScroll.appendChild(el('h5', { text: 'Multiverse Bridges (' + (inE.length + outE.length) + ')' }));
          var bl = el('div', { class: 'mcu-chip-list' });
          inE.forEach(function (e) {
            var s = realitiesById[e.from];
            bl.appendChild(el('button', { type: 'button', class: 'mcu-link-chip', text: '← ' + s.short + ' (' + e.label + ')', onclick: function () { if (s.epoch > state.epoch) { state.epoch = s.epoch; syncEpochs(); computeTargets(); } flyTo('r:' + s.id, 1.45); } }));
          });
          outE.forEach(function (e) {
            var d = realitiesById[e.to];
            bl.appendChild(el('button', { type: 'button', class: 'mcu-link-chip', text: '→ ' + d.short + ' (' + e.label + ')', onclick: function () { if (d.epoch > state.epoch) { state.epoch = d.epoch; syncEpochs(); computeTargets(); } flyTo('r:' + d.id, 1.45); } }));
          });
          drawerScroll.appendChild(bl);
        }

        var rStories = data.stories.filter(function (s) { return s.realityId === raw.id; });
        if (rStories.length) {
          drawerScroll.appendChild(el('h5', { text: 'Stories Set Here (' + rStories.length + ')' }));
          var sl = el('div', { class: 'mcu-chip-list' });
          rStories.slice(0, 26).forEach(function (s) {
            sl.appendChild(el('button', { type: 'button', class: 'mcu-link-chip', text: s.title, onclick: function () { flyTo('s:' + s.id, 1.9); } }));
          });
          drawerScroll.appendChild(sl);
        }
      } else if (n.kind === 'story') {
        drawerScroll.appendChild(el('h4', { text: raw.title }));
        drawerScroll.appendChild(el('div', { class: 'mcu-badges' }, [
          el('span', { class: 'mcu-badge t' + raw.canonTier, text: raw.earth }),
          el('span', { class: 'mcu-badge ' + (raw.status === 'Canceled' ? 'danger' : raw.status === 'Upcoming' ? 't1' : 't2'), text: raw.status }),
          el('span', { class: 'mcu-badge', text: raw.medium })
        ]));
        drawerScroll.appendChild(el('p', { html: '<strong>Released:</strong> ' + raw.releaseDate + ' · <strong>In-Universe:</strong> ' + raw.inUniverseLabel }));
        drawerScroll.appendChild(el('p', { text: raw.summary }));
        drawerScroll.appendChild(el('p', { html: '<strong>Characters:</strong> ' + raw.characters }));
        if (raw.postCredits) drawerScroll.appendChild(el('p', { html: '<strong>Post-credits:</strong> ' + raw.postCredits }));
        if (raw.connections) drawerScroll.appendChild(el('p', { html: '<strong>Connections:</strong> ' + raw.connections }));
        if (raw.auditNote) drawerScroll.appendChild(el('div', { class: 'mcu-audit-box', text: 'Phase-2 audit: ' + raw.auditNote }));

        var fil = data.storyLinks.filter(function (l) { return l.from === raw.id || l.to === raw.id; });
        if (fil.length) {
          drawerScroll.appendChild(el('h5', { text: 'Story Filaments (' + fil.length + ')' }));
          var fl = el('div', { class: 'mcu-chip-list' });
          fil.forEach(function (l) {
            var oid = l.from === raw.id ? l.to : l.from;
            var os = storiesById[oid];
            var arrow = l.from === raw.id ? '→ ' : '← ';
            fl.appendChild(el('button', { type: 'button', class: 'mcu-link-chip', text: arrow + os.title, onclick: function () { flyTo('s:' + os.id, 1.8); } }));
          });
          drawerScroll.appendChild(fl);
        }
        drawerScroll.appendChild(el('div', { class: 'mcu-chip-list', style: 'margin-top:9px' }, [
          el('button', { type: 'button', class: 'mcu-link-chip', text: 'Hub: ' + realitiesById[raw.realityId].short, onclick: function () { setMode('tree', false); flyTo('r:' + raw.realityId, 1.45); } }),
          el('button', { type: 'button', class: 'mcu-link-chip', text: 'Branch ' + String(raw.branch).padStart(2, '0'), onclick: function () { setMode('orbit', true); flyTo('b:' + raw.branch, 1.25); } })
        ]));
      } else if (n.kind === 'branch') {
        drawerScroll.appendChild(el('h4', { text: 'Branch ' + String(raw.id).padStart(2, '0') + ' · ' + raw.title }));
        drawerScroll.appendChild(el('div', { class: 'mcu-badges' }, [
          el('span', { class: 'mcu-badge t' + raw.canonTierNum, text: TIERS[raw.canonTierNum].label }),
          el('span', { class: 'mcu-badge', text: fmt(raw.words) + ' words' }),
          el('span', { class: 'mcu-badge', text: raw.titlesCount + ' indexed' }),
          el('span', { class: 'mcu-badge warn', text: raw.auditFixes + ' fixes' })
        ]));
        drawerScroll.appendChild(el('p', { text: raw.summary }));
        var bridges = data.crossMatrix.filter(function (x) { return x.from === raw.id || x.to === raw.id; });
        drawerScroll.appendChild(el('h5', { text: 'Crossover Bridges (' + bridges.length + ')' }));
        var brList = el('div', { class: 'mcu-custody-list' });
        bridges.forEach(function (br) {
          var oid = br.from === raw.id ? br.to : br.from;
          var ob = branchesById[oid];
          brList.appendChild(el('div', { class: 'mcu-custody-item', style: 'cursor:pointer', onclick: function () { flyTo('b:' + oid, 1.15); } }, [
            el('div', { class: 'yr', text: '↔ ' + String(ob.id).padStart(2, '0') + ' ' + ob.short + ' · strength ' + br.weight + '/5' }),
            el('div', { text: br.label })
          ]));
        });
        drawerScroll.appendChild(brList);
      } else if (n.kind === 'artifact') {
        drawerScroll.appendChild(el('h4', { text: raw.name }));
        drawerScroll.appendChild(el('div', { class: 'mcu-badges' }, [
          el('span', { class: 'mcu-badge ' + (raw.status === 'destroyed' ? 'danger' : raw.status === 'active' ? 't2' : 'warn'), text: raw.statusLabel }),
          el('span', { class: 'mcu-badge', text: raw.category }),
          el('span', { class: 'mcu-badge', text: raw.origin })
        ]));
        var replayBtn = el('button', {
          type: 'button', class: 'mcu-btn-primary', text: '▶ Replay Custody',
          onclick: function () {
            clearInterval(replayTimer);
            state.replayStep = 0;
            renderDossierSteps();
            replayTimer = setInterval(function () {
              state.replayStep++;
              if (state.replayStep >= raw.steps.length) {
                clearInterval(replayTimer);
                state.replayStep = -1;
              }
              renderDossierSteps();
            }, 900);
          }
        });
        drawerScroll.appendChild(replayBtn);
        var cl = el('div', { class: 'mcu-custody-list' });
        function renderDossierSteps() {
          cl.innerHTML = '';
          raw.steps.forEach(function (st, idx) {
            cl.appendChild(el('div', { class: 'mcu-custody-item' + (state.replayStep === idx ? ' lit' : '') }, [
              el('div', { class: 'yr', text: st.year + ' · ' + st.title + ' (' + st.holder + ')' }),
              el('div', { text: st.event })
            ]));
          });
        }
        renderDossierSteps();
        drawerScroll.appendChild(cl);
        if (raw.holderIds && raw.holderIds.length) {
          drawerScroll.appendChild(el('h5', { text: 'Linked Characters' }));
          var hl = el('div', { class: 'mcu-chip-list' });
          raw.holderIds.forEach(function (cid) {
            var ch = charsById[cid];
            if (!ch) return;
            hl.appendChild(el('button', { type: 'button', class: 'mcu-link-chip', text: ch.name, onclick: function () { flyTo('c:' + cid, 1.45); } }));
          });
          drawerScroll.appendChild(hl);
        }
      } else if (n.kind === 'char') {
        var fCls = raw.status === 'dead' ? 'danger' : raw.status === 'stasis' ? 'warn' : raw.status === 'memory_wiped' ? 'battle' : 't2';
        drawerScroll.appendChild(el('h4', { text: raw.name }));
        drawerScroll.appendChild(el('div', { class: 'mcu-badges' }, [
          el('span', { class: 'mcu-badge ' + fCls, text: raw.statusText }),
          el('span', { class: 'mcu-badge', text: raw.alias }),
          el('span', { class: 'mcu-badge', text: raw.earth })
        ]));
        drawerScroll.appendChild(el('p', { text: raw.arc }));
        drawerScroll.appendChild(el('p', { html: '<strong>First:</strong> ' + raw.first + ' · <strong>Latest:</strong> ' + raw.latest }));
        if (raw.artifactIds && raw.artifactIds.length) {
          drawerScroll.appendChild(el('h5', { text: 'Linked Artifacts' }));
          var al = el('div', { class: 'mcu-chip-list' });
          raw.artifactIds.forEach(function (aid) {
            var ar = artifactsById[aid];
            if (!ar) return;
            al.appendChild(el('button', { type: 'button', class: 'mcu-link-chip', text: ar.name, onclick: function () { flyTo('a:' + aid, 1.45); } }));
          });
          drawerScroll.appendChild(al);
        }
        drawerScroll.appendChild(el('h5', { text: 'Branches Crossed' }));
        var bl2 = el('div', { class: 'mcu-chip-list' });
        raw.branches.forEach(function (bid) {
          bl2.appendChild(el('button', { type: 'button', class: 'mcu-link-chip', text: String(bid).padStart(2, '0') + ' ' + branchesById[bid].short, onclick: function () { setMode('orbit', true); flyTo('b:' + bid, 1.15); } }));
        });
        drawerScroll.appendChild(bl2);
      }
    }

    function renderExplore() {
      var kindBar = el('div', { class: 'mcu-pills', style: 'margin-bottom:8px' });
      [
        ['stories', 'Stories (' + data.stories.length + ')'],
        ['realities', 'Earths (' + data.realities.length + ')'],
        ['characters', 'Fates (' + data.characters.length + ')'],
        ['artifacts', 'Artifacts (' + data.artifacts.length + ')'],
        ['factions', 'Factions (' + data.factions.length + ')']
      ].forEach(function (p) {
        kindBar.appendChild(el('button', {
          type: 'button', class: 'mcu-pill', 'aria-pressed': String(state.exploreKind === p[0]),
          text: p[1],
          onclick: function () { state.exploreKind = p[0]; renderExplore(); }
        }));
      });

      var filterInput = el('input', {
        type: 'search', placeholder: 'Filter list…', value: state.exploreQuery,
        style: 'width:100%;appearance:none;background:var(--a-input-bg);border:1px solid var(--a-line-2);border-radius:6px;padding:5px 8px;font:400 11.5px var(--font-sans);color:var(--a-fg);margin-bottom:6px',
        oninput: function (e) { state.exploreQuery = e.target.value; renderList(); }
      });

      var list = el('div', { class: 'mcu-dir-list' });
      drawerScroll.innerHTML = '';
      drawerScroll.appendChild(kindBar);
      drawerScroll.appendChild(filterInput);
      drawerScroll.appendChild(list);

      function renderList() {
        var q = state.exploreQuery.trim().toLowerCase();
        list.innerHTML = '';
        if (state.exploreKind === 'stories') {
          data.stories.filter(function (s) { return !q || (s.title + ' ' + s.earth + ' ' + s.medium + ' ' + s.summary).toLowerCase().indexOf(q) !== -1; }).forEach(function (s) {
            list.appendChild(el('button', {
              type: 'button', class: 'mcu-dir-item',
              onclick: function () {
                if (state.mode !== 'tree' && state.mode !== 'timewarp') setMode('timewarp', false);
                state.drawerTab = 'dossier';
                flyTo('s:' + s.id, 1.8);
              }
            }, [el('strong', { text: s.title }), el('span', { class: 'sub', text: s.releaseDate.slice(0, 7) + ' · ' + s.inUniverseLabel + ' · ' + s.earth })]));
          });
        } else if (state.exploreKind === 'realities') {
          data.realities.filter(function (r) { return !q || (r.label + ' ' + r.titles).toLowerCase().indexOf(q) !== -1; }).forEach(function (r) {
            list.appendChild(el('button', {
              type: 'button', class: 'mcu-dir-item',
              onclick: function () {
                setMode('tree', false);
                if (r.epoch > state.epoch) { state.epoch = r.epoch; syncEpochs(); computeTargets(); }
                state.drawerTab = 'dossier';
                flyTo('r:' + r.id, 1.5);
              }
            }, [el('strong', { text: r.label }), el('span', { class: 'sub', text: TIERS[r.tier].label + ' · ' + r.provenance + ' · ' + r.status })]));
          });
        } else if (state.exploreKind === 'characters') {
          data.characters.filter(function (c) { return !q || (c.name + ' ' + c.alias + ' ' + c.statusText).toLowerCase().indexOf(q) !== -1; }).forEach(function (c) {
            list.appendChild(el('button', {
              type: 'button', class: 'mcu-dir-item',
              onclick: function () { setMode('fates', false); state.drawerTab = 'dossier'; flyTo('c:' + c.id, 1.45); }
            }, [el('strong', { text: c.name }), el('span', { class: 'sub', text: c.statusText + ' · ' + c.earth })]));
          });
        } else if (state.exploreKind === 'artifacts') {
          data.artifacts.filter(function (a) { return !q || (a.name + ' ' + a.statusLabel).toLowerCase().indexOf(q) !== -1; }).forEach(function (a) {
            list.appendChild(el('button', {
              type: 'button', class: 'mcu-dir-item',
              onclick: function () { setMode('fates', false); state.drawerTab = 'dossier'; flyTo('a:' + a.id, 1.45); }
            }, [el('strong', { text: a.name }), el('span', { class: 'sub', text: a.statusLabel + ' · ' + a.category })]));
          });
        } else {
          data.factions.filter(function (f) { return !q || (f.name + ' ' + f.summary).toLowerCase().indexOf(q) !== -1; }).forEach(function (f) {
            list.appendChild(el('div', { class: 'mcu-custody-item' }, [
              el('div', { class: 'yr', text: f.category + ' · ' + f.status + ' · ' + f.hq }),
              el('strong', { style: 'font-size:11.6px', text: f.name }),
              el('div', { style: 'font-size:10.8px;color:var(--a-fg2);margin-top:2px', text: f.summary })
            ]));
          });
          drawerScroll.appendChild(el('h5', { text: 'Seven Core Power Systems' }));
          data.powerSystems.forEach(function (ps) {
            drawerScroll.appendChild(el('div', { class: 'mcu-custody-item', style: 'margin-bottom:5px' }, [
              el('div', { class: 'yr', text: ps.name }),
              el('div', { style: 'font-size:10.6px;color:var(--a-fg2)', text: ps.rules + ' (' + ps.keyArtifacts + ')' })
            ]));
          });
        }
      }
      renderList();
    }

    function renderAudit() {
      var tabs = el('div', { class: 'mcu-pills', style: 'margin-bottom:8px' });
      [['diffs', 'Top 10 Fixes'], ['bars', 'Swarm Depth'], ['log', 'Full Log (' + data.meta.correctionsTotal + ')']].forEach(function (t) {
        tabs.appendChild(el('button', {
          type: 'button', class: 'mcu-pill', 'aria-pressed': String(state.auditTab === t[0]),
          text: t[1],
          onclick: function () { state.auditTab = t[0]; renderAudit(); }
        }));
      });
      drawerScroll.innerHTML = '';
      drawerScroll.appendChild(tabs);

      if (state.auditTab === 'diffs') {
        data.topDiffs.forEach(function (d) {
          drawerScroll.appendChild(el('div', { class: 'mcu-diff-card' }, [
            el('div', { style: 'display:flex;justify-content:space-between;gap:5px' }, [
              el('span', { class: 'mcu-badge ' + (d.severity === 'Critical' ? 'danger' : 'warn'), text: d.severity }),
              el('button', { type: 'button', class: 'mcu-link-chip', style: 'padding:1px 6px;font-size:9.5px', text: 'Locate ↗', onclick: function () {
                var target = nodeMap['r:' + d.target] ? 'r:' + d.target : 's:' + d.target;
                if (target.indexOf('r:') === 0) setMode('tree', false);
                state.drawerTab = 'dossier';
                flyTo(target, 1.65);
              } })
            ]),
            el('h6', { text: d.topic }),
            el('div', { class: 'mcu-diff-before', html: '<strong>Before:</strong> ' + d.before }),
            el('div', { class: 'mcu-diff-after', html: '<strong>Verified:</strong> ' + d.after })
          ]));
        });
      } else if (state.auditTab === 'bars') {
        var mp = el('div', { class: 'mcu-pills', style: 'margin-bottom:8px' });
        [['words', 'Words'], ['titlesCount', 'Entries'], ['auditFixes', 'Fixes']].forEach(function (m) {
          mp.appendChild(el('button', {
            type: 'button', class: 'mcu-pill', 'aria-pressed': String(state.auditMetric === m[0]),
            text: m[1], onclick: function () { state.auditMetric = m[0]; renderAudit(); }
          }));
        });
        drawerScroll.appendChild(mp);
        var maxV = Math.max.apply(null, data.branches.map(function (b) { return b[state.auditMetric] || 0; })) || 1;
        data.branches.forEach(function (b) {
          var v = b[state.auditMetric] || 0;
          var row = el('div', { class: 'mcu-bar-row', style: 'cursor:pointer', onclick: function () { setMode('orbit', false); state.drawerTab = 'dossier'; flyTo('b:' + b.id, 1.15); } }, [
            el('div', { class: 'lbl', text: String(b.id).padStart(2, '0') + ' ' + b.short }),
            el('div', { class: 'mcu-bar-track' }, el('div', { class: 'mcu-bar-fill', style: 'width:' + Math.max(3, (v / maxV) * 100).toFixed(1) + '%;background:var(' + TIERS[b.canonTierNum].css + ')' })),
            el('div', { class: 'val', text: fmt(v) })
          ]);
          drawerScroll.appendChild(row);
        });
      } else {
        var cp = el('div', { class: 'mcu-pills', style: 'margin-bottom:8px' });
        data.audits.forEach(function (a) {
          cp.appendChild(el('button', {
            type: 'button', class: 'mcu-pill', 'aria-pressed': String(state.auditCluster === a.id),
            text: a.label + ' (' + a.correctionsCount + ')',
            onclick: function () { state.auditCluster = a.id; renderAudit(); }
          }));
        });
        drawerScroll.appendChild(cp);
        var cur = data.audits.filter(function (a) { return a.id === state.auditCluster; })[0] || data.audits[0];
        drawerScroll.appendChild(el('p', { html: '<strong>' + cur.name + ':</strong> ' + cur.synthesis }));
        drawerScroll.appendChild(el('h5', { text: 'Corrections (' + cur.correctionsCount + ')' }));
        cur.corrections.forEach(function (c) { drawerScroll.appendChild(el('div', { class: 'mcu-custody-item', style: 'margin-bottom:4px;font-size:10.6px', text: c })); });
        drawerScroll.appendChild(el('h5', { text: 'Missing Stories Added (' + cur.additionsCount + ')' }));
        cur.additions.forEach(function (m) { drawerScroll.appendChild(el('div', { class: 'mcu-custody-item', style: 'margin-bottom:4px;border-left-color:var(--a-t2);font-size:10.6px', text: m })); });
      }
    }

    // --------------------------------------------------------- canvas render
    var ctx = canvas.getContext('2d');
    var mmCtx = minimapCanvas.getContext('2d');

    function css(varName, fb) {
      return getComputedStyle(fig).getPropertyValue(varName).trim() || fb;
    }

    function toScr(nx, ny) {
      var padX = 48, padY = 48;
      var wx = padX + nx * (cw - padX * 2);
      var wy = padY + ny * (ch - padY * 2);
      var cx = padX + cam.x * (cw - padX * 2);
      var cy = padY + cam.y * (ch - padY * 2);
      return { x: (wx - cx) * cam.zoom + cw / 2, y: (wy - cy) * cam.zoom + ch / 2 };
    }

    function scrToNorm(sx, sy) {
      var padX = 48, padY = 48;
      var cx = padX + cam.x * (cw - padX * 2);
      var cy = padY + cam.y * (ch - padY * 2);
      var wx = (sx - cw / 2) / cam.zoom + cx;
      var wy = (sy - ch / 2) / cam.zoom + cy;
      return { x: (wx - padX) / (cw - padX * 2), y: (wy - padY) / (ch - padY * 2) };
    }

    function resize() {
      var rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      cw = rect.width; ch = rect.height;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      minimapCanvas.width = Math.round(mmW * dpr);
      minimapCanvas.height = Math.round(mmH * dpr);
      mmCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function nodeColor(n) {
      if (state.mode === 'fates' && n.kind === 'char') {
        var fg = FATE_GROUPS.filter(function (g) { return g.key === n.status; })[0];
        return fg ? fg.color : '#94a3b8';
      }
      if (state.mode === 'tree' && n.kind === 'reality' && state.epoch >= 4) {
        if (n.status === 'destroyed') return css('--a-danger', '#f43f5e');
        if (n.id === 'battleworld') return css('--a-battle', '#c084fc');
      }
      return css(TIERS[n.tier] ? TIERS[n.tier].css : '--a-t1', '#3b82f6');
    }

    function drawFrame(ts) {
      var t = (ts || 0) * 0.001;
      var isCosmos = (state.theme === 'cosmos');

      // Smooth spring lerp camera & nodes
      cam.x += (targetCam.x - cam.x) * 0.14;
      cam.y += (targetCam.y - cam.y) * 0.14;
      cam.zoom += (targetCam.zoom - cam.zoom) * 0.14;
      nodes.forEach(function (n) {
        n.x += (n.tx - n.x) * 0.12;
        n.y += (n.ty - n.y) * 0.12;
        n.r += (n.tr - n.r) * 0.12;
        n.alpha += (n.talpha - n.alpha) * 0.14;
      });

      var bg = css('--a-canvas', '#050811');
      var fg = css('--a-fg', '#f1f5f9');
      var fg3 = css('--a-fg3', '#94a3b8');
      var tipBg = css('--a-tip-bg', '#0a101d');

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);

      // Ambient cosmic backdrop (starfield + soft nebula glows)
      if (isCosmos) {
        var neb1 = ctx.createRadialGradient(cw * 0.5, ch * 0.25, 10, cw * 0.5, ch * 0.25, cw * 0.42);
        neb1.addColorStop(0, 'rgba(139, 92, 246, 0.12)');
        neb1.addColorStop(1, 'rgba(5, 8, 17, 0)');
        ctx.fillStyle = neb1;
        ctx.fillRect(0, 0, cw, ch);

        var neb2 = ctx.createRadialGradient(cw * 0.45, ch * 0.52, 10, cw * 0.45, ch * 0.52, cw * 0.48);
        neb2.addColorStop(0, 'rgba(14, 165, 233, 0.08)');
        neb2.addColorStop(1, 'rgba(5, 8, 17, 0)');
        ctx.fillStyle = neb2;
        ctx.fillRect(0, 0, cw, ch);

        ctx.fillStyle = '#e2e8f0';
        stars.forEach(function (st) {
          var tw = 0.5 + 0.5 * Math.sin(t * 1.1 + st.p);
          ctx.globalAlpha = st.a * (0.45 + 0.55 * tw);
          ctx.beginPath();
          ctx.arc(st.x * cw, st.y * ch, st.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }

      // Mode-specific axes / guides
      if (state.mode === 'timewarp') {
        ctx.save();
        ctx.font = '500 9.5px "IBM Plex Mono", monospace';
        ctx.strokeStyle = isCosmos ? 'rgba(148,163,184,0.10)' : 'rgba(40,40,40,0.08)';
        ctx.lineWidth = 1;
        [1995, 2000, 2008, 2012, 2016, 2020, 2024, 2026, 2029].forEach(function (yr) {
          var p = toScr(releaseX(yr), 0.5);
          ctx.beginPath(); ctx.moveTo(p.x, 0); ctx.lineTo(p.x, ch); ctx.stroke();
          ctx.fillStyle = fg3;
          ctx.textAlign = 'center';
          ctx.fillText(String(yr), p.x, ch - 42);
        });
        [[-5000, 'Ancient'], [1945, '1945'], [1968, '1968'], [1995, '1995'], [2012, '2012'], [2018, '2018'], [2023, '2023'], [2026, '2026'], [2028, '2028']].forEach(function (pair) {
          var p = toScr(0.5, warpY(pair[0]));
          ctx.beginPath(); ctx.moveTo(0, p.y); ctx.lineTo(cw, p.y); ctx.stroke();
          ctx.fillStyle = fg3;
          ctx.textAlign = 'left';
          ctx.fillText(pair[1], 14, p.y - 4);
        });
        // Real-time diagonal
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = isCosmos ? 'rgba(56,189,248,0.34)' : 'rgba(1,85,191,0.34)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (var ry = 2005; ry <= 2029; ry += 0.5) {
          var dp = toScr(releaseX(ry), warpY(ry));
          if (ry === 2005) ctx.moveTo(dp.x, dp.y); else ctx.lineTo(dp.x, dp.y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        // Time-jump arcs
        data.timeJumps.forEach(function (tj) {
          var p1 = toScr(releaseX(tj.releaseYear), warpY(tj.fromInUniv));
          var p2 = toScr(releaseX(tj.releaseYear), warpY(tj.toInUniv));
          ctx.strokeStyle = tj.kind === 'quantum' ? '#3b82f6' : tj.kind === 'multiverse' ? '#c084fc' : '#f59e0b';
          ctx.globalAlpha = 0.42;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.quadraticCurveTo(p1.x - 28 * cam.zoom, (p1.y + p2.y) / 2, p2.x, p2.y);
          ctx.stroke();
        });
        ctx.restore();
      } else if (state.mode === 'orbit') {
        var oCenter = toScr(0.50, 0.50);
        ctx.save();
        ctx.strokeStyle = isCosmos ? 'rgba(148,163,184,0.14)' : 'rgba(40,40,40,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(oCenter.x, oCenter.y, (cw - 96) * 0.298 * cam.zoom, (ch - 96) * 0.322 * cam.zoom, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (state.mode === 'fates') {
        var fCenter = toScr(0.50, 0.50);
        ctx.save();
        ctx.strokeStyle = isCosmos ? 'rgba(148,163,184,0.12)' : 'rgba(40,40,40,0.10)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.ellipse(fCenter.x, fCenter.y, (cw - 96) * 0.155 * cam.zoom, (ch - 96) * 0.195 * cam.zoom, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(fCenter.x, fCenter.y, (cw - 96) * 0.375 * cam.zoom, (ch - 96) * 0.405 * cam.zoom, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      var activeUid = state.hoverUid || state.selectedUid;

      // Edges layer
      if (state.mode === 'tree') {
        // Reality-to-reality bridges
        data.edges.forEach(function (e, idx) {
          var a = nodeMap['r:' + e.from], b = nodeMap['r:' + e.to];
          if (!a || !b || a.alpha < 0.08 || b.alpha < 0.08) return;
          if (state.epoch < 5 && e.epoch > state.epoch) return;
          var pa = toScr(a.x, a.y), pb = toScr(b.x, b.y);
          var dx = pb.x - pa.x, dy = pb.y - pa.y, len = Math.hypot(dx, dy) || 1;
          var bend = (idx % 2 === 0 ? 1 : -1) * Math.min(28, len * 0.14);
          var cx = (pa.x + pb.x) / 2 - (dy / len) * bend;
          var cy = (pa.y + pb.y) / 2 + (dx / len) * bend;
          var conn = (activeUid === a.uid || activeUid === b.uid);
          var col = EDGE_COL[e.type] || '#64748b';
          ctx.save();
          ctx.strokeStyle = col;
          ctx.lineWidth = conn ? 2.4 : 1.1;
          ctx.globalAlpha = conn ? 0.92 : (Math.min(a.alpha, b.alpha) * 0.28);
          if (e.type === 'spin_off') ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.quadraticCurveTo(cx, cy, pb.x, pb.y); ctx.stroke();
          ctx.setLineDash([]);
          if (conn || (state.epoch >= 4 && e.type === 'collapse')) {
            var u = (t * (e.type === 'collapse' ? 0.45 : 0.3) + idx * 0.17) % 1;
            var iv = 1 - u;
            ctx.fillStyle = col;
            ctx.globalAlpha = 0.95;
            ctx.beginPath();
            ctx.arc(iv * iv * pa.x + 2 * iv * u * cx + u * u * pb.x, iv * iv * pa.y + 2 * iv * u * cy + u * u * pb.y, conn ? 3.2 : 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });

        // Faint story tethers + highlighted story filaments
        if (state.showStories) {
          data.storyLinks.forEach(function (l) {
            var a = nodeMap['s:' + l.from], b = nodeMap['s:' + l.to];
            if (!a || !b || a.alpha < 0.2 || b.alpha < 0.2) return;
            var hi = (activeUid === a.uid || activeUid === b.uid);
            if (!hi && cam.zoom < 1.35) return;
            var pa = toScr(a.x, a.y), pb = toScr(b.x, b.y);
            ctx.save();
            ctx.strokeStyle = hi ? css('--a-accent', '#38bdf8') : 'rgba(148,163,184,0.16)';
            ctx.lineWidth = hi ? 1.8 : 0.7;
            ctx.globalAlpha = hi ? 0.9 : 0.3;
            ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
            ctx.restore();
          });
        }
      } else if (state.mode === 'timewarp') {
        data.storyLinks.forEach(function (l) {
          var a = nodeMap['s:' + l.from], b = nodeMap['s:' + l.to];
          if (!a || !b) return;
          var hi = (activeUid === a.uid || activeUid === b.uid);
          if (!hi) return;
          var pa = toScr(a.x, a.y), pb = toScr(b.x, b.y);
          ctx.save();
          ctx.strokeStyle = css('--a-accent', '#38bdf8');
          ctx.lineWidth = 2.0;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.quadraticCurveTo((pa.x + pb.x) / 2, Math.min(pa.y, pb.y) - 24, pb.x, pb.y);
          ctx.stroke();
          ctx.restore();
        });
      } else if (state.mode === 'orbit') {
        var oCtr = toScr(0.50, 0.50);
        data.crossMatrix.forEach(function (cm, idx) {
          var a = nodeMap['b:' + cm.from], b = nodeMap['b:' + cm.to];
          if (!a || !b) return;
          var pa = toScr(a.x, a.y), pb = toScr(b.x, b.y);
          var conn = (activeUid === a.uid || activeUid === b.uid);
          ctx.save();
          ctx.strokeStyle = conn ? css('--a-accent', '#38bdf8') : css(TIERS[a.tier].css, '#3b82f6');
          ctx.lineWidth = conn ? (1.2 + cm.weight * 0.55) : (0.5 + cm.weight * 0.25);
          ctx.globalAlpha = conn ? 0.90 : (0.08 + cm.weight * 0.04);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.quadraticCurveTo(oCtr.x, oCtr.y, pb.x, pb.y);
          ctx.stroke();
          if (conn) {
            var u = (t * 0.35 + idx * 0.13) % 1;
            var iv = 1 - u;
            ctx.fillStyle = css('--a-accent', '#38bdf8');
            ctx.globalAlpha = 0.95;
            ctx.beginPath();
            ctx.arc(iv * iv * pa.x + 2 * iv * u * oCtr.x + u * u * pb.x, iv * iv * pa.y + 2 * iv * u * oCtr.y + u * u * pb.y, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });
      } else if (state.mode === 'fates') {
        data.characters.forEach(function (c) {
          var cn = nodeMap['c:' + c.id];
          (c.artifactIds || []).forEach(function (aid, idx) {
            var an = nodeMap['a:' + aid];
            if (!cn || !an) return;
            var conn = (activeUid === cn.uid || activeUid === an.uid);
            var pa = toScr(an.x, an.y), pb = toScr(cn.x, cn.y);
            ctx.save();
            ctx.strokeStyle = conn ? css('--a-gold', '#fbbf24') : nodeColor(cn);
            ctx.lineWidth = conn ? 2.1 : 0.9;
            ctx.globalAlpha = conn ? 0.92 : 0.20;
            ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
            if (conn) {
              var u = (t * 0.42 + idx * 0.21) % 1;
              ctx.fillStyle = css('--a-gold', '#fbbf24');
              ctx.globalAlpha = 1;
              ctx.beginPath();
              ctx.arc(pa.x + (pb.x - pa.x) * u, pa.y + (pb.y - pa.y) * u, 2.8, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          });
        });
      }

      // Nodes layer + collect label candidates
      var labels = [];
      nodes.forEach(function (n, idx) {
        if (n.alpha < 0.04) return;
        var p = toScr(n.x, n.y);
        if (p.x < -30 || p.x > cw + 30 || p.y < -30 || p.y > ch + 30) return;
        var r = Math.max(2.2, n.r * Math.pow(cam.zoom, 0.35));
        var col = nodeColor(n);
        var isSel = (n.uid === state.selectedUid);
        var isHov = (n.uid === state.hoverUid);

        ctx.save();
        ctx.globalAlpha = n.alpha;

        // Shockwave pulse on Doomsday destroyed/battleworld hubs
        if (state.mode === 'tree' && n.kind === 'reality' && state.epoch >= 4 && (n.status === 'destroyed' || n.id === 'battleworld')) {
          var pulse = (Math.sin(t * 2.6 + idx) + 1) * 0.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r + 4 + pulse * 10, 0, Math.PI * 2);
          ctx.strokeStyle = col;
          ctx.globalAlpha = (1 - pulse) * 0.55;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.globalAlpha = n.alpha;
        }

        if (isSel || isHov || (isCosmos && r >= 7)) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, r + (isSel ? 7 : isHov ? 5 : 4), 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.globalAlpha = isSel ? 0.28 : isHov ? 0.22 : 0.10;
          ctx.fill();
          ctx.globalAlpha = n.alpha;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        if (n.kind === 'story' && n.raw.status === 'Upcoming') {
          ctx.fillStyle = bg;
          ctx.fill();
          ctx.lineWidth = isSel ? 2.5 : 1.5;
          ctx.strokeStyle = col;
          ctx.stroke();
        } else {
          ctx.fillStyle = n.kind === 'story' ? col : bg;
          ctx.fill();
          ctx.lineWidth = isSel ? 2.8 : (n.kind === 'story' ? 0.8 : 2.1);
          ctx.strokeStyle = isSel ? fg : col;
          ctx.stroke();
          if (n.kind !== 'story') {
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(2.2, r * 0.44), 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
          }
        }
        ctx.restore();

        // Determine label priority for collision-free engine
        var prio = 0;
        if (isSel) prio = 100;
        else if (isHov) prio = 95;
        else if (n.kind === 'reality' && n.alpha > 0.5) prio = (n.id === 'earth-616' || n.id === 'battleworld' || n.id === 'yggdrasil' || n.id === 'earth-828' || n.id === 'earth-10005' || n.id === 'earth-1127') ? 85 : 65;
        else if (n.kind === 'branch' || n.kind === 'artifact') prio = 75;
        else if (n.kind === 'char') prio = (n.id === 'doom' || n.id === 'steve' || n.id === 'loki' || n.id === 'wanda' || n.id === 'tony-1438') ? 72 : 52;
        else if (n.kind === 'story' && state.mode === 'timewarp') prio = ['iron-man-1', 'endgame', 'doomsday', 'secret-wars', 'ff-first-steps', 'eternals', 'brand-new-day'].indexOf(n.id) !== -1 ? 70 : (cam.zoom > 1.35 ? 40 : 0);
        else if (n.kind === 'story' && cam.zoom > 1.45 && n.alpha > 0.5) prio = 35;

        if (state.showLabels && prio > 0) {
          labels.push({ n: n, x: p.x, y: p.y, r: r, prio: prio, isSel: isSel || isHov });
        }
      });

      // Collision-free AABB label rendering
      labels.sort(function (a, b) { return b.prio - a.prio; });
      var placed = [
        // Reserve UI chrome zones
        { x1: 0, y1: 0, x2: 330, y2: 52 },
        { x1: cw - 52, y1: 0, x2: cw, y2: 120 },
        { x1: 0, y1: ch - 36, x2: 420, y2: ch }
      ];
      if (cw > 720) placed.push({ x1: cw - 166, y1: ch - 110, x2: cw, y2: ch });

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      labels.forEach(function (L) {
        var fontSz = L.isSel ? 11 : (L.prio >= 70 ? 10.5 : 9.5);
        ctx.font = (L.isSel || L.prio >= 75 ? '600 ' : '500 ') + fontSz + 'px Inter, sans-serif';
        var txt = L.n.label;
        var tw = ctx.measureText(txt).width + 8;
        var th = fontSz + 6;
        var tries = [
          [L.x, L.y + L.r + th / 2 + 2],
          [L.x, L.y - L.r - th / 2 - 2],
          [L.x + L.r + tw / 2 + 4, L.y]
        ];
        for (var ti = 0; ti < tries.length; ti++) {
          var lx = tries[ti][0], ly = tries[ti][1];
          var box = { x1: lx - tw / 2, y1: ly - th / 2, x2: lx + tw / 2, y2: ly + th / 2 };
          if (box.x1 < 4 || box.x2 > cw - 4 || box.y1 < 4 || box.y2 > ch - 4) continue;
          var hit = !L.isSel && placed.some(function (pb) {
            return !(box.x2 < pb.x1 || box.x1 > pb.x2 || box.y2 < pb.y1 || box.y1 > pb.y2);
          });
          if (!hit) {
            placed.push(box);
            ctx.fillStyle = tipBg;
            ctx.globalAlpha = L.isSel ? 0.96 : 0.78;
            ctx.fillRect(box.x1, box.y1, tw, th);
            ctx.globalAlpha = 1;
            ctx.fillStyle = L.isSel ? css('--a-accent', '#38bdf8') : fg;
            ctx.fillText(txt, lx, ly);
            break;
          }
        }
      });
      ctx.restore();

      // Minimap radar (desktop)
      if (cw > 720) {
        mmCtx.clearRect(0, 0, mmW, mmH);
        nodes.forEach(function (n) {
          if (n.alpha < 0.2) return;
          mmCtx.fillStyle = nodeColor(n);
          mmCtx.globalAlpha = n.kind === 'story' ? 0.45 : 0.95;
          mmCtx.beginPath();
          mmCtx.arc(6 + n.x * (mmW - 12), 6 + n.y * (mmH - 12), n.kind === 'story' ? 1.1 : 2.1, 0, Math.PI * 2);
          mmCtx.fill();
        });
        mmCtx.globalAlpha = 1;
        var tl = scrToNorm(0, 0), br = scrToNorm(cw, ch);
        var vx = 6 + tl.x * (mmW - 12), vy = 6 + tl.y * (mmH - 12);
        var vw = (br.x - tl.x) * (mmW - 12), vh = (br.y - tl.y) * (mmH - 12);
        mmCtx.strokeStyle = css('--a-accent', '#38bdf8');
        mmCtx.lineWidth = 1.2;
        mmCtx.strokeRect(vx, vy, vw, vh);
      }
    }

    // --------------------------------------------------- pointer interactions
    var drag = { on: false, moved: false, sx: 0, sy: 0, cx: 0, cy: 0 };

    function hitNode(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var x = clientX - rect.left, y = clientY - rect.top;
      var best = null, bd = 22;
      nodes.forEach(function (n) {
        if (n.alpha < 0.22) return;
        var p = toScr(n.x, n.y);
        var rad = Math.max(n.r * Math.pow(cam.zoom, 0.35), 8) + 6;
        var d = Math.hypot(x - p.x, y - p.y);
        // Prefer major hubs over tiny orbiting stars on tight tie
        var score = d - (n.kind !== 'story' ? 3 : 0);
        if (d < rad && score < bd) { best = n; bd = score; }
      });
      return { node: best, x: x, y: y };
    }

    canvas.addEventListener('pointerdown', function (e) {
      drag.on = true; drag.moved = false;
      drag.sx = e.clientX; drag.sy = e.clientY;
      drag.cx = targetCam.x; drag.cy = targetCam.y;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', function (e) {
      if (drag.on) {
        var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
        if (Math.hypot(dx, dy) > 4) drag.moved = true;
        targetCam.x = Math.max(0.02, Math.min(0.98, drag.cx - dx / ((cw - 96) * cam.zoom)));
        targetCam.y = Math.max(0.02, Math.min(0.98, drag.cy - dy / ((ch - 96) * cam.zoom)));
        tip.classList.remove('show');
        return;
      }
      var res = hitNode(e.clientX, e.clientY);
      state.hoverUid = res.node ? res.node.uid : null;
      canvas.style.cursor = res.node ? 'pointer' : 'grab';
      if (res.node) {
        var sub = res.node.kind === 'story' ? res.node.raw.releaseDate.slice(0, 7) + ' · ' + res.node.raw.inUniverseLabel + ' · ' + res.node.raw.earth
          : res.node.kind === 'reality' ? TIERS[res.node.tier].label + ' · ' + res.node.raw.provenance + ' · ' + res.node.raw.status
          : res.node.kind === 'branch' ? fmt(res.node.raw.words) + ' words · ' + res.node.raw.auditFixes + ' fixes'
          : res.node.kind === 'char' ? res.node.raw.statusText + ' · ' + res.node.raw.earth
          : res.node.raw.statusLabel;
        tip.innerHTML = '<strong>' + res.node.fullLabel + '</strong><span class="sub">' + sub + '</span>';
        tip.style.left = Math.min(cw - 255, Math.max(10, res.x + 14)) + 'px';
        tip.style.top = Math.min(ch - 65, Math.max(10, res.y - 12)) + 'px';
        tip.classList.add('show');
      } else {
        tip.classList.remove('show');
      }
    });

    canvas.addEventListener('pointerup', function (e) {
      drag.on = false;
      if (!drag.moved) {
        var res = hitNode(e.clientX, e.clientY);
        if (res.node) {
          state.selectedUid = res.node.uid;
          state.drawerTab = 'dossier';
          if (!state.drawerOpen) {
            state.drawerOpen = true;
            workspace.classList.remove('drawer-closed');
            drawerBtn.setAttribute('aria-pressed', 'true');
            setTimeout(resize, 30);
          }
          renderDrawer();
        }
      }
    });

    canvas.addEventListener('dblclick', function (e) {
      var res = hitNode(e.clientX, e.clientY);
      if (res.node) flyTo(res.node.uid, Math.min(3.5, targetCam.zoom * 1.6));
      else targetCam.zoom = Math.min(3.5, targetCam.zoom * 1.45);
    });

    canvas.addEventListener('pointerleave', function () {
      drag.on = false;
      state.hoverUid = null;
      tip.classList.remove('show');
    });

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var f = e.deltaY < 0 ? 1.14 : 0.88;
      targetCam.zoom = Math.max(0.55, Math.min(4.0, targetCam.zoom * f));
    }, { passive: false });

    // Minimap click/drag pan
    function mmPan(e) {
      var r = minimapCanvas.getBoundingClientRect();
      targetCam.x = Math.max(0, Math.min(1, (e.clientX - r.left - 6) / (r.width - 12)));
      targetCam.y = Math.max(0, Math.min(1, (e.clientY - r.top - 6) / (r.height - 12)));
    }
    var mmDrag = false;
    minimapCanvas.addEventListener('pointerdown', function (e) { mmDrag = true; mmPan(e); });
    minimapCanvas.addEventListener('pointermove', function (e) { if (mmDrag) mmPan(e); });
    window.addEventListener('pointerup', function () { mmDrag = false; });

    // Keyboard shortcuts
    document.addEventListener('keydown', function (e) {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === 'Escape' && state.fullscreen) toggleFullscreen();
      if (!state.fullscreen && !state.visible) return;
      if (e.key === '1') setMode('tree', true);
      else if (e.key === '2') setMode('timewarp', true);
      else if (e.key === '3') setMode('orbit', true);
      else if (e.key === '4') setMode('fates', true);
      else if (e.key === '+' || e.key === '=') targetCam.zoom = Math.min(4.0, targetCam.zoom * 1.25);
      else if (e.key === '-') targetCam.zoom = Math.max(0.55, targetCam.zoom / 1.25);
      else if (e.key === '0') resetCam();
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { state.visible = entries[0].isIntersecting; }, { threshold: 0.02 }).observe(fig);
    }
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
    else window.addEventListener('resize', resize);

    function loop(ts) {
      if (state.visible || state.fullscreen) drawFrame(ts);
      requestAnimationFrame(loop);
    }

    updateLegend();
    resize();
    renderDrawer();
    requestAnimationFrame(loop);

    return function (opts) {
      stopPlay();
      if (opts.mode) setMode(opts.mode, !opts.node);
      if (opts.epoch) { state.epoch = Number(opts.epoch); syncEpochs(); computeTargets(); }
      if (opts.tier) { state.tierFilter = String(opts.tier); syncSubbar(); computeTargets(); }
      if (opts.tab) state.drawerTab = opts.tab;
      if (opts.explore) state.exploreKind = opts.explore;
      if (opts.audittab) state.auditTab = opts.audittab;
      if (opts.cluster) state.auditCluster = opts.cluster;
      if (opts.node) {
        var uid = opts.node;
        if (!nodeMap[uid]) {
          ['r:', 's:', 'b:', 'a:', 'c:'].some(function (pref) {
            if (nodeMap[pref + opts.node]) { uid = pref + opts.node; return true; }
            return false;
          });
        }
        if (nodeMap[uid]) {
          state.drawerTab = opts.tab || 'dossier';
          flyTo(uid, uid.indexOf('s:') === 0 ? 1.8 : 1.45);
        }
      } else {
        renderDrawer();
      }
      if (!state.drawerOpen) {
        state.drawerOpen = true;
        workspace.classList.remove('drawer-closed');
        drawerBtn.setAttribute('aria-pressed', 'true');
        setTimeout(resize, 30);
      }
    };
  }

  function boot() {
    var fig = document.getElementById('mcu-atlas');
    if (!fig) return;
    fig.innerHTML = '<div class="mcu-loading">Initializing MCU Multiverse Observatory (34 realities · 148 stories · 224,358 words)…</div>';
    var src = fig.getAttribute('data-src');
    fetch(src)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) { atlasCtrl = mountAtlas(fig, data); })
      .catch(function (err) { fig.innerHTML = '<div class="mcu-loading">Failed to load atlas data (' + err.message + ').</div>'; });

    document.querySelectorAll('a.act[href="#mcu-atlas"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var opts = {};
        Array.prototype.slice.call(a.attributes).forEach(function (attr) {
          if (attr.name.indexOf('data-') === 0) opts[attr.name.slice(5)] = attr.value;
        });
        if (atlasCtrl) atlasCtrl(opts);
        fig.scrollIntoView({ behavior: 'smooth', block: 'center' });
        fig.classList.remove('is-flashed');
        void fig.offsetWidth;
        fig.classList.add('is-flashed');
        setTimeout(function () { fig.classList.remove('is-flashed'); }, 1100);
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
