/* The seven figures of "Reading my own McDonald's export". Plain SVG, no libraries. */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isZh = /^zh/.test(document.documentElement.lang), L = (en, zh) => isZh ? zh : en; // newer figures carry both languages; the others go through js/zh/mcdonalds.js
  const zhPlace = s => (isZh && window.zhT ? window.zhT(s) : null) || s;
  const ymZh = d => `${+d.slice(0, 4)}年${+d.slice(5, 7)}月`, fmtDateL = d => L(fmtDate(d), `${ymZh(d)}${+d.slice(8, 10)}日`);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const fmtMoney = v => '$' + Number(v).toFixed(2);
  const fmtInt = v => Math.round(Number(v)).toLocaleString('en-US');
  const fmtYM = ym => { const [y, m] = ym.split('-'); return `${MONTHS[+m - 1]} ${y}`; };
  const fmtYMShort = ym => { const [y, m] = ym.split('-'); return `${MONTHS[+m - 1]} ’${y.slice(2)}`; };
  const fmtDate = d => { const [y, m, dd] = d.split('-'); return `${MONTHS[+m - 1]} ${+dd}, ${y}`; };
  const fmtDateShort = d => { const [, m, dd] = d.split('-'); return `${MONTHS[+m - 1]} ${+dd}`; };
  const fmtHr = h => h === 0 ? '12 am' : h < 12 ? `${h} am` : h === 12 ? 'noon' : `${h - 12} pm`;
  const escHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ------------------------------------------------------------- DOM / SVG / Theme helpers */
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
    let last = 0;
    if (typeof ResizeObserver === 'undefined') return;
    new ResizeObserver(() => {
      const w = stageW(node);
      if (Math.abs(w - last) >= 4) { last = w; fn(); }
    }).observe(node);
  }
  /* An inline link scrolls its figure under a resting cursor, which fires hover events. Ignore
     hover until the pointer moves, so the link's selection stays. */
  let lastPt = null, heldPt = null;
  function trackPointer(e) {
    if (heldPt && (e.type === 'pointerdown' || Math.hypot(e.clientX - heldPt.x, e.clientY - heldPt.y) > 2)) heldPt = null;
    lastPt = { x: e.clientX, y: e.clientY };
  }
  document.addEventListener('pointermove', trackPointer, { capture: true, passive: true });
  document.addEventListener('pointerdown', trackPointer, { capture: true, passive: true });
  const holdHover = () => { heldPt = lastPt; };
  const hoverHeld = () => heldPt !== null;

  function setReadout(elOut, leftHtml, rightHtml) {
    if (window.zhT) leftHtml = leftHtml.replace(/ \((<span class="blue">[^<]*<\/span>), (<span class="amber">[^<]*<\/span>)\)/, '（$1，$2）');
    elOut.innerHTML = `<span>${leftHtml}</span>${rightHtml ? `<span>${rightHtml}</span>` : ''}`;
  }
  function makeShell(fig, name, legendItems, buttons) {
    const body = fig.querySelector('.mcd-body');
    body.innerHTML = '';
    const head = h('div', 'mcd-head');
    const leg = h('div', 'mcd-legend');
    for (const it of legendItems) {
      const sp = h('span', it.cls || '');
      sp.appendChild(h('i'));
      sp.appendChild(document.createTextNode(it.label));
      leg.appendChild(sp);
    }
    head.appendChild(leg);

    const actions = h('div', 'mcd-actions');
    const btns = {};
    for (const b of buttons) {
      const btn = h('button', b.cls || '', b.label);
      btn.type = 'button';
      btn.dataset.act = b.key;
      if (b.pressed !== undefined) btn.setAttribute('aria-pressed', b.pressed ? 'true' : 'false');
      actions.appendChild(btn);
      btns[b.key] = btn;
    }
    head.appendChild(actions);
    body.appendChild(head);

    const subpills = h('div', 'mcd-subpills');
    subpills.hidden = true;
    body.appendChild(subpills);

    const stage = h('div', 'mcd-stage');
    stage.tabIndex = 0;
    stage.setAttribute('role', 'group');
    stage.setAttribute('aria-label', `${name}. Use left and right arrow keys to step through the data.`);
    body.appendChild(stage);

    const readout = h('div', 'mcd-readout');
    body.appendChild(readout);

    // The readout changes on every hover, so only presses, key steps and links are announced.
    const status = h('div', 'visually-hidden');
    status.setAttribute('role', 'status');
    body.appendChild(status);
    const say = () => { status.textContent = [...readout.children].map(n => n.textContent).join(window.zhT ? ' · ' : '. '); };
    const announce = () => { if (window.zhT) queueMicrotask(say); else say(); }; // On a Chinese page, after the readout is translated.
    body.addEventListener('click', e => { if (e.target.closest('button')) announce(); });

    fig.classList.add('ready');
    return { body, head, leg, actions, btns, subpills, stage, readout, announce };
  }
  function bindKeys(shell, onStep) {
    shell.stage.addEventListener('keydown', e => {
      if (e.target !== shell.stage || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault(); holdHover(); onStep(d); shell.announce();
    });
  }

  /* ============================================================================
     FIGURE 2 (#mcd-journey): Drag-Brush 52-Month Mirror Timeline + Gliding Spend Dot + 17s Pulse
     ============================================================================ */
  function buildJourney(fig, data) {
    const shell = makeShell(fig, 'Monthly visits, spend and marketing pushes', [
      { cls: 'blue', label: 'Home (45)' },
      { cls: 'amber', label: 'Road (26)' },
      { cls: 'hollow', label: 'Dormant pushes (83)' },
      { cls: 'teal', label: 'Cum. spend ($667.85)' },
    ], [
      { key: 'replay17', label: '▶ Replay 17s', cls: 'accent', pressed: false },
    ]);

    const months = data.monthly;
    const cumSpendM = [];
    let csAcc = 0;
    for (const m of months) { csAcc = Math.round((csAcc + m.spend) * 100) / 100; cumSpendM.push(csAcc); }

    let brush = null, dormantSpan = false, hoverIdx = 22, dragState = null;
    let replaySec = null, replayRaf = 0;

    const svg = el('svg', { class: 'mcd-chart brushable', role: 'img', 'aria-label': '83 marketing pushes and no meals until June 2024, then 71 meals over 30 months and a running total of $667.85' });
    shell.stage.appendChild(svg);

    function stopReplay() {
      cancelAnimationFrame(replayRaf);
      replaySec = null;
      shell.btns.replay17.textContent = '▶ Replay 17s';
      shell.btns.replay17.setAttribute('aria-pressed', 'false');
    }

    function draw() {
      const W = stageW(shell.stage), narrow = W < 520, H = narrow ? 298 : 322;
      svg.innerHTML = '';
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

      const ml = narrow ? 36 : 46, mr = narrow ? 14 : 44, mt = 30, mb = 28;
      const pw = W - ml - mr;
      const spineY = Math.round(mt + (H - mt - mb) * 0.54);
      const topH = spineY - mt, botH = H - mb - spineY;
      const step = pw / months.length;
      const bw = Math.max(3.4, step - (narrow ? 1.4 : 3.0));
      const xAt = i => ml + (i + 0.5) * step;
      const cumY = i => H - mb - (cumSpendM[i] / 700) * (botH - 8);

      const optX = ml + 22 * step, phX = ml + 29 * step, bosX = ml + 41 * step;

      const defs = el('defs');
      const gDorm = el('linearGradient', { id: 'mcd-j-dorm', x1: '0%', y1: '0%', x2: '100%', y2: '0%' });
      gDorm.appendChild(el('stop', { offset: '0%', 'stop-color': 'var(--m-amber)', 'stop-opacity': '0.025' }));
      gDorm.appendChild(el('stop', { offset: '100%', 'stop-color': 'var(--m-amber)', 'stop-opacity': '0.085' }));
      defs.appendChild(gDorm);
      svg.appendChild(defs);

      svg.appendChild(el('rect', { x: ml, y: mt, width: optX - ml, height: H - mt - mb, fill: 'url(#mcd-j-dorm)' }));
      svg.appendChild(el('rect', { x: bosX, y: mt, width: ml + pw - bosX, height: H - mt - mb, fill: 'var(--m-blue)', opacity: 0.032 }));

      for (const [xx, cls] of [[optX, 'bench red'], [phX, 'bench'], [bosX, 'bench blue']]) {
        svg.appendChild(el('line', { class: cls, x1: xx.toFixed(1), y1: xx === phX ? mt + 32 : mt - 4, x2: xx.toFixed(1), y2: H - mb }));
      }
      if (!narrow) {
        svg.appendChild(el('text', { class: 'small amber', x: (ml + optX) / 2, y: mt - 10, 'text-anchor': 'middle' }, 'Dormant · 663d · 83 pushes'));
        svg.appendChild(el('text', { class: 'small ink', x: (optX + phX) / 2, y: mt - 10, 'text-anchor': 'middle' }, 'I · NYC & NJ'));
        svg.appendChild(el('text', { class: 'small ink', x: (phX + bosX) / 2, y: mt - 10, 'text-anchor': 'middle' }, 'II · Philadelphia'));
        svg.appendChild(el('text', { class: 'small blue', x: (bosX + ml + pw) / 2, y: mt - 10, 'text-anchor': 'middle' }, 'III · Boston & Trips'));
      } else {
        svg.appendChild(el('text', { class: 'small amber', x: (ml + optX) / 2, y: mt - 10, 'text-anchor': 'middle' }, '663d dormant'));
        svg.appendChild(el('text', { class: 'small blue', x: (optX + ml + pw) / 2, y: mt - 10, 'text-anchor': 'middle' }, 'NYC → Philly → Boston'));
      }

      const maxTop = 8, maxSp = 90;
      for (const v of [4, 8]) {
        const y = spineY - (v / maxTop) * topH;
        svg.appendChild(el('line', { class: 'grid', x1: ml, y1: y, x2: ml + pw, y2: y }));
        svg.appendChild(el('text', { class: 'mono small', x: ml - 6, y: y + 3.5, 'text-anchor': 'end' }, `${v}`));
      }
      for (const sp of [30, 60]) {
        const y = spineY + (sp / maxSp) * botH;
        svg.appendChild(el('line', { class: 'grid', x1: ml, y1: y, x2: ml + pw, y2: y }));
        svg.appendChild(el('text', { class: 'mono small', x: ml - 6, y: y + 3.5, 'text-anchor': 'end' }, `$${sp}`));
      }
      svg.appendChild(el('line', { class: 'axis', x1: ml, y1: spineY, x2: ml + pw, y2: spineY }));
      svg.appendChild(el('text', { class: 'small', x: ml + 3, y: mt + 11 }, narrow ? 'Meals / mo ↑' : 'Meals / mo ↑ (dormant pushes scaled)'));
      svg.appendChild(el('text', { class: 'small', x: ml + 3, y: spineY + 13 }, 'Monthly spend ↓'));

      if (brush) {
        const bx0 = ml + brush[0] * step, bx1 = ml + (brush[1] + 1) * step;
        svg.appendChild(el('rect', { class: 'brush-band', x: bx0.toFixed(1), y: mt, width: (bx1 - bx0).toFixed(1), height: H - mt - mb }));
        svg.appendChild(el('line', { class: 'brush-edge', x1: bx0.toFixed(1), y1: mt, x2: bx0.toFixed(1), y2: H - mb }));
        svg.appendChild(el('line', { class: 'brush-edge', x1: bx1.toFixed(1), y1: mt, x2: bx1.toFixed(1), y2: H - mb }));
      }

      const curCol = el('rect', { x: -40, y: mt, width: step, height: H - mt - mb, fill: 'var(--fg)', opacity: 0.05, 'pointer-events': 'none' });
      const curLine = el('line', { class: 'cursor', x1: -20, y1: mt, x2: -20, y2: H - mb });
      svg.append(curCol, curLine);

      months.forEach((m, i) => {
        const x = ml + i * step + (step - bw) / 2;
        const inBrush = !brush || (i >= brush[0] && i <= brush[1]);
        const op = inBrush ? 0.92 : 0.2;
        if (i < 22 && m.push > 0) {
          const bh = (Math.min(13, m.push) * 0.55 / maxTop) * topH;
          svg.appendChild(el('rect', { x: x.toFixed(1), y: (spineY - bh).toFixed(1), width: bw.toFixed(1), height: Math.max(2, bh).toFixed(1), rx: 1.2, fill: 'var(--m-amber)', opacity: inBrush ? 0.34 : 0.1, stroke: 'var(--m-amber)', 'stroke-width': 0.8 }));
        } else if (m.orders > 0) {
          let curY = spineY;
          if (m.home_orders > 0) {
            const bh = (m.home_orders / maxTop) * topH; curY -= bh;
            svg.appendChild(el('rect', { class: 'bar blue', x: x.toFixed(1), y: curY.toFixed(1), width: bw.toFixed(1), height: Math.max(2, bh).toFixed(1), rx: 1.2, opacity: op }));
          }
          if (m.road_orders > 0) {
            const bh = (m.road_orders / maxTop) * topH; curY -= bh;
            svg.appendChild(el('rect', { class: 'bar amber', x: x.toFixed(1), y: curY.toFixed(1), width: bw.toFixed(1), height: Math.max(2, bh).toFixed(1), rx: 1.2, opacity: op }));
          }
        }
        if (m.spend > 0) {
          const sh = (m.spend / maxSp) * botH;
          svg.appendChild(el('rect', { class: 'bar ink', x: x.toFixed(1), y: (spineY + 0.8).toFixed(1), width: bw.toFixed(1), height: Math.max(2, sh).toFixed(1), rx: 1.2, opacity: inBrush ? 0.72 : 0.18 }));
        }
        if (m.m.endsWith('-01')) {
          svg.appendChild(el('text', { class: 'mono small', x: xAt(i).toFixed(1), y: H - 8, 'text-anchor': 'middle' }, m.m.slice(0, 4)));
        }
      });

      const cumPts = months.map((m, i) => `${xAt(i).toFixed(1)},${cumY(i).toFixed(1)}`);
      svg.appendChild(el('polyline', { class: 'line teal', points: cumPts.join(' '), opacity: 0.9, 'pointer-events': 'none' }));
      if (!narrow) svg.appendChild(el('text', { class: 'teal mono small', x: ml + pw + 5, y: cumY(months.length - 1) + 3 }, '$668'));

      // Gliding cumulative-spend jewel dot on curve!
      const cumDot = el('circle', { cx: -20, cy: -20, r: 4, fill: 'var(--bg)', stroke: 'var(--m-teal)', 'stroke-width': 2, 'pointer-events': 'none' });
      svg.appendChild(cumDot);

      // Subtle milestone diamond markers (Chicago HQ Feb '26, LAX Oct '26)
      for (const [ym, col] of [['2026-02', 'var(--m-red)'], ['2026-10', 'var(--m-teal)']]) {
        const mi = months.findIndex(m => m.m === ym);
        if (mi >= 0) {
          const mx = xAt(mi), my = spineY - (months[mi].orders / maxTop) * topH - 7;
          svg.appendChild(el('polygon', { points: `${mx},${my - 3.5} ${mx + 3.5},${my} ${mx},${my + 3.5} ${mx - 3.5},${my}`, fill: col, opacity: 0.85, 'pointer-events': 'none' }));
        }
      }

      // Live inline 17s opt-out annotation right on the Jun 20 spine
      const optLabel = replaySec !== null
        ? (replaySec >= 17 ? '+17.0s · PUSHES: OFF FOREVER' : `Jun 20 ’24 · +${replaySec.toFixed(1)}s after paying…`)
        : (narrow ? 'Opt-out (+17s)' : 'Jun 20 ’24 · 1st meal & +17s opt-out');
      svg.appendChild(el('text', { class: 'red halo small', x: optX + 5, y: mt + 24 }, optLabel));
      if (replaySec !== null) {
        const pulseR = 4 + (replaySec % 1) * 11;
        svg.appendChild(el('circle', { cx: optX.toFixed(1), cy: spineY, r: pulseR.toFixed(1), fill: 'none', stroke: 'var(--m-red)', 'stroke-width': 1.6, opacity: Math.max(0.15, 1 - (replaySec % 1)) }));
      }

      const hit = el('rect', { class: 'hit', x: ml, y: mt, width: pw, height: H - mt - mb });
      const idxFromEvt = e => {
        const r = svg.getBoundingClientRect();
        return clamp(Math.floor(((e.clientX - r.left) * (W / r.width) - ml) / step), 0, months.length - 1);
      };
      hit.addEventListener('pointerdown', e => { stopReplay(); dragState = { start: idxFromEvt(e), moved: false, prev: brush, prevDormant: dormantSpan }; hit.setPointerCapture(e.pointerId); });
      hit.addEventListener('pointermove', e => {
        const i = idxFromEvt(e);
        if (dragState) {
          if (i !== dragState.start) dragState.moved = true;
          dormantSpan = false;
          brush = [Math.min(dragState.start, i), Math.max(dragState.start, i)];
          draw(); return;
        }
        if (!brush && replaySec === null && !hoverHeld()) { hoverIdx = i; updateReadout(); }
      });
      hit.addEventListener('pointerup', e => {
        if (!dragState) return;
        if (!dragState.moved) { brush = null; hoverIdx = idxFromEvt(e); draw(); }
        dragState = null;
      });
      // The browser takes over the gesture when a touch turns into a vertical scroll.
      hit.addEventListener('pointercancel', () => {
        if (!dragState) return;
        brush = dragState.prev; dormantSpan = dragState.prevDormant; dragState = null; draw();
      });
      svg.appendChild(hit);

      function updateReadout() {
        if (replaySec !== null) {
          curCol.style.display = curLine.style.display = 'none';
          cumDot.setAttribute('cx', xAt(22).toFixed(1)); cumDot.setAttribute('cy', cumY(22).toFixed(1));
          const ev = replaySec < 17 ? '17:38:24 UTC (+0s) · Paid $9.99 at Manhattan kiosk'
            : replaySec < 34 ? '17:38:41 UTC (+17s) · Switched Push Notifications OFF (83 → 0 forever)'
            : '17:39:06 UTC (+42s) · Order-ready ping still fires; 0 marketing pushes ever again';
          setReadout(shell.readout, `<strong>+${replaySec.toFixed(1)}s</strong> · <span class="${replaySec >= 17 ? 'red' : 'blue'}">${ev}</span>`, 'Jun 20, 2024');
          return;
        }
        if (brush) {
          curCol.style.display = curLine.style.display = 'none';
          cumDot.setAttribute('cx', xAt(brush[1]).toFixed(1)); cumDot.setAttribute('cy', cumY(brush[1]).toFixed(1));
          const slice = months.slice(brush[0], brush[1] + 1);
          const totOrd = slice.reduce((a, m) => a + m.orders, 0);
          const totHome = slice.reduce((a, m) => a + m.home_orders, 0);
          const totRoad = slice.reduce((a, m) => a + m.road_orders, 0);
          const totSp = slice.reduce((a, m) => a + m.spend, 0);
          const totDeals = slice.reduce((a, m) => a + m.deals, 0);
          const totPush = slice.reduce((a, m) => a + m.push, 0);
          const totPts = slice.reduce((a, m) => a + m.pts, 0);
          if (dormantSpan) {
            const jun = months[brush[1] + 1].push;
            setReadout(shell.readout, `<strong>Aug 27 ’22 – Jun 20 ’24</strong> · 663 days · <span class="amber">${totPush + jun} marketing pushes</span> (${jun} in June 2024), 0 meals`, 'Click chart to clear brush');
            return;
          }
          const spanLbl = `${fmtYMShort(months[brush[0]].m)} – ${fmtYMShort(months[brush[1]].m)} (${slice.length} mo)`;
          if (totOrd === 0) {
            setReadout(shell.readout, `<strong>${spanLbl}</strong> · <span class="amber">${totPush} marketing pushes</span>, 0 meals, $0.00`, 'Click chart to clear brush');
          } else {
            setReadout(shell.readout,
              `<strong>${spanLbl}</strong> · <strong>${totOrd} meals</strong> (<span class="blue">${totHome} home</span>, <span class="amber">${totRoad} road</span>) · <span class="teal">${fmtMoney(totSp)}</span>`,
              `Avg ${fmtMoney(totSp / totOrd)} · ${Math.round((totDeals / totOrd) * 100)}% deals · ${fmtInt(totPts)} pts`
            );
          }
          return;
        }
        const m = months[clamp(hoverIdx, 0, months.length - 1)];
        const cx = xAt(hoverIdx);
        curCol.setAttribute('x', (ml + hoverIdx * step).toFixed(1));
        curLine.setAttribute('x1', cx.toFixed(1)); curLine.setAttribute('x2', cx.toFixed(1));
        cumDot.setAttribute('cx', cx.toFixed(1)); cumDot.setAttribute('cy', cumY(hoverIdx).toFixed(1));
        const extra = m.m === '2026-02' ? ' · <span class="red">Chicago Global HQ</span>' : (m.m === '2026-10' ? ' · <span class="teal">LAX MCOPCO (4×)</span>' : (m.push ? ` · <span class="amber">${m.push} pushes before the first meal</span>` : ''));
        if (hoverIdx < 22) {
          const tag = m.notable && m.notable.length ? ` · <span class="ink">${escHtml((m.notable[0].ver || m.notable[0].name).slice(0, 28))}</span>` : '';
          setReadout(shell.readout, `<strong>${fmtYM(m.m)}</strong> · Dormant (<span class="amber">${m.push} pushes</span>, $0 spent)${tag}`, 'Drag across months to sum any span');
        } else {
          setReadout(shell.readout,
            `<strong>${fmtYM(m.m)}</strong> · <strong>${m.orders} meal${m.orders === 1 ? '' : 's'}</strong> (<span class="blue">${m.home_orders} home</span>, <span class="amber">${m.road_orders} road</span>) · ${fmtMoney(m.spend)}${extra}`,
            `Cumulative: <span class="teal">${fmtMoney(cumSpendM[hoverIdx])}</span> · drag to brush`
          );
        }
      }
      updateReadout();
    }

    function startReplay17() {
      if (replaySec !== null) { stopReplay(); draw(); return; }
      brush = null; dormantSpan = false; hoverIdx = 22; replaySec = 0;
      shell.btns.replay17.textContent = '❚❚ Stop';
      shell.btns.replay17.setAttribute('aria-pressed', 'true');
      let lastTs = performance.now();
      function step(now) {
        if (replaySec === null) return;
        const dt = clamp((now - lastTs) / 1000, 0, 0.08); // a late frame can carry an earlier time than the press
        lastTs = now;
        replaySec += dt * 7.5;
        if (replaySec >= 43) { stopReplay(); draw(); return; }
        draw();
        replayRaf = requestAnimationFrame(step);
      }
      replayRaf = requestAnimationFrame(step);
    }

    shell.btns.replay17.addEventListener('click', startReplay17);
    bindKeys(shell, d => { stopReplay(); brush = null; dormantSpan = false; hoverIdx = clamp(hoverIdx + d, 0, months.length - 1); draw(); });
    observeWidth(shell.stage, draw);
    draw();

    const ERAS = { dormant: [0, 21], nyc: [22, 28], philly: [29, 40], boston: [41, 51] };
    return {
      announce: shell.announce,
      setEra(k) { stopReplay(); brush = ERAS[k] ? [...ERAS[k]] : null; dormantSpan = k === 'dormant'; draw(); },
      replay17() { stopReplay(); startReplay17(); },
    };
  }

  /* ============================================================================
     FIGURE 3 (#mcd-rhythm): Twin Synchronized 24-Hour Watch Dials (Home vs. Road + Linked Mon–Sun)
     ============================================================================ */
  function buildRhythm(fig, data) {
    const shell = makeShell(fig, 'Order times at home and on the road', [
      { cls: 'blue', label: 'Home (45)' },
      { cls: 'amber', label: 'Road (26)' },
      { cls: 'hollow', label: '11p–7a empty (0)' },
    ], [
      { key: 'sweep', label: '▶ Sweep 24h', cls: 'accent', pressed: false },
    ]);

    const orders = data.orders;
    let activeHr = 19;    // 0..23 synchronized hand position (starts at 7 pm peak!)
    let lockedWd = null;  // 0..6 weekday cross-filter (null = all days)
    let sweeping = false, sweepTimer = 0;

    const svg = el('svg', { class: 'mcd-chart', role: 'img', 'aria-label': 'Two 24-hour dials. At home orders peak at 6 to 7 pm with none at breakfast; on the road they cluster around 11 am and noon' });
    shell.stage.appendChild(svg);

    function stopSweep() {
      sweeping = false; clearInterval(sweepTimer);
      shell.btns.sweep.textContent = '▶ Sweep 24h';
      shell.btns.sweep.setAttribute('aria-pressed', 'false');
    }

    function draw() {
      const W = stageW(shell.stage);
      const stack = W < 540;
      const dialR = stack ? Math.min(82, W * 0.28) : Math.min(96, W * 0.16);
      const rIn = dialR * 0.26;
      const panelPadTop = 44;
      const barOffset = 86;
      const panelBot = barOffset + 22; // weekday labels sit at barOffset + 13
      const cy1 = dialR + panelPadTop;
      const midY = Math.round(cy1 + dialR + panelBot + 10);
      const cy2 = Math.round(midY + dialR + panelPadTop + 6);
      const H = stack ? Math.round(cy2 + dialR + panelBot + 4) : Math.round(cy1 + dialR + panelBot + 6);
      svg.innerHTML = '';
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

      const subset = lockedWd === null ? orders : orders.filter(o => o.local_wd === lockedWd);
      const homeOrds = subset.filter(o => o.is_home);
      const roadOrds = subset.filter(o => !o.is_home);

      // Same radial max scale across BOTH dials so visual area/length is 100% honest 1-to-1!
      const hBins = Array.from({ length: 24 }, () => []);
      const rBins = Array.from({ length: 24 }, () => []);
      // Four orders have a date but no known hour: they count in the weekday bars, not on a dial.
      const timed = list => list.filter(o => o.local_hour !== null);
      timed(homeOrds).forEach(o => hBins[o.local_hour].push(o));
      timed(roadOrds).forEach(o => rBins[o.local_hour].push(o));
      const maxHr = Math.max(4, ...hBins.map(a => a.length), ...rBins.map(a => a.length));

      // Weekday totals (always computed from ALL orders so clicking any day bar works anytime!)
      const wdHomeAll = Array.from({ length: 7 }, (_, w) => orders.filter(o => o.is_home && o.local_wd === w).length);
      const wdRoadAll = Array.from({ length: 7 }, (_, w) => orders.filter(o => !o.is_home && o.local_wd === w).length);
      const maxWd = Math.max(...wdHomeAll, ...wdRoadAll);
      const angOf = hr => (hr / 24) * Math.PI * 2 - Math.PI / 2;

      const drawClockSide = (sideIdx, cx, cy, title, subTag, bins, wdCounts, col, isHome) => {
        // Title above dial
        svg.appendChild(el('text', { class: (isHome ? 'blue ' : 'amber ') + 'title', x: cx, y: cy - dialR - 28, 'text-anchor': 'middle' }, title));

        // Subtle outer bezel & sleep corridor (11 pm .. 7 am)
        svg.appendChild(el('circle', { cx, cy, r: dialR + 5, fill: 'var(--m-paper)', stroke: 'var(--line-2)', 'stroke-width': 1.1 }));
        svg.appendChild(el('circle', { cx, cy, r: dialR, fill: 'var(--bg)', stroke: 'var(--line)', 'stroke-width': 0.85 }));

        const aS0 = angOf(23), aS1 = angOf(31);
        const sx0 = cx + Math.cos(aS0) * dialR, sy0 = cy + Math.sin(aS0) * dialR;
        const sx1 = cx + Math.cos(aS1) * dialR, sy1 = cy + Math.sin(aS1) * dialR;
        svg.appendChild(el('path', {
          d: `M${cx},${cy} L${sx0.toFixed(1)},${sy0.toFixed(1)} A${dialR},${dialR} 0 0 1 ${sx1.toFixed(1)},${sy1.toFixed(1)} Z`,
          fill: 'var(--fg)', opacity: 0.045,
        }));

        // Concentric reference ring (50% of max) + 24 crisp watch ticks
        svg.appendChild(el('circle', { cx, cy, r: (rIn + (dialR - rIn) * 0.5).toFixed(1), fill: 'none', stroke: 'var(--line)', 'stroke-width': 0.7, 'stroke-dasharray': '2.5 2.5' }));
        for (let hr = 0; hr < 24; hr++) {
          const a = angOf(hr), maj = hr % 6 === 0;
          const t0 = dialR - (maj ? 6 : 3), t1 = dialR - 0.5;
          svg.appendChild(el('line', {
            x1: (cx + Math.cos(a) * t0).toFixed(1), y1: (cy + Math.sin(a) * t0).toFixed(1),
            x2: (cx + Math.cos(a) * t1).toFixed(1), y2: (cy + Math.sin(a) * t1).toFixed(1),
            stroke: maj ? 'var(--fg-2)' : 'var(--line-2)', 'stroke-width': maj ? 1.2 : 0.7,
          }));
        }

        // Cardinal clock labels (12a, 6a, 12p, 6p)
        for (const [hr, lbl] of [[0, '12a'], [6, '6a'], [12, '12p'], [18, '6p']]) {
          const a = angOf(hr);
          const lx = cx + Math.cos(a) * (dialR + 14), ly = cy + Math.sin(a) * (dialR + 14) + 3.5;
          svg.appendChild(el('text', { class: 'mono small strong', x: lx.toFixed(1), y: ly.toFixed(1), 'text-anchor': 'middle' }, lbl));
        }

        // 24 radial hour petals (square-root scaled so area tracks volume honestly!)
        const pad = 0.032;
        for (let hr = 0; hr < 24; hr++) {
          const n = bins[hr].length;
          if (!n) continue;
          const a0 = angOf(hr) + pad, a1 = angOf(hr + 1) - pad;
          const rOut = rIn + Math.sqrt(n / maxHr) * (dialR - rIn - 5);
          const p0x = cx + Math.cos(a0) * rIn, p0y = cy + Math.sin(a0) * rIn;
          const p1x = cx + Math.cos(a0) * rOut, p1y = cy + Math.sin(a0) * rOut;
          const p2x = cx + Math.cos(a1) * rOut, p2y = cy + Math.sin(a1) * rOut;
          const p3x = cx + Math.cos(a1) * rIn, p3y = cy + Math.sin(a1) * rIn;
          const isHot = hr === activeHr;
          svg.appendChild(el('path', {
            d: `M${p0x.toFixed(1)},${p0y.toFixed(1)} L${p1x.toFixed(1)},${p1y.toFixed(1)} A${rOut.toFixed(1)},${rOut.toFixed(1)} 0 0 1 ${p2x.toFixed(1)},${p2y.toFixed(1)} L${p3x.toFixed(1)},${p3y.toFixed(1)} A${rIn.toFixed(1)},${rIn.toFixed(1)} 0 0 0 ${p0x.toFixed(1)},${p0y.toFixed(1)} Z`,
            fill: col, opacity: isHot ? 0.98 : 0.68,
            stroke: isHot ? 'var(--fg)' : 'none', 'stroke-width': isHot ? 1.4 : 0,
          }));
        }

        // Synchronized sweeping mechanical clock hand (points to activeHr + 0.5!)
        const hAng = angOf(activeHr + 0.5);
        const hx = cx + Math.cos(hAng) * (dialR - 5), hy = cy + Math.sin(hAng) * (dialR - 5);
        const tx = cx - Math.cos(hAng) * 10, ty = cy - Math.sin(hAng) * 10;
        svg.appendChild(el('line', { x1: tx.toFixed(1), y1: ty.toFixed(1), x2: hx.toFixed(1), y2: hy.toFixed(1), stroke: 'var(--fg)', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: 0.72, 'pointer-events': 'none' }));

        // Center hub jewel displaying active-hour count on THIS clock
        const curCnt = bins[activeHr].length;
        svg.appendChild(el('circle', { cx, cy, r: rIn, fill: 'var(--bg)', stroke: curCnt > 0 ? col : 'var(--line-2)', 'stroke-width': curCnt > 0 ? 1.6 : 1 }));
        svg.appendChild(el('text', { class: (curCnt > 0 ? (isHome ? 'blue ' : 'amber ') : '') + 'mono strong', x: cx, y: cy + 4, 'text-anchor': 'middle', style: 'font-size:12px' }, String(curCnt)));

        // Direct pointer interaction across the entire dial (hover or drag sweeps BOTH clock hands!)
        const dialHit = el('circle', { cx, cy, r: dialR + 12, fill: 'transparent', style: 'cursor:pointer' });
        const pickFromEvt = e => {
          const r = svg.getBoundingClientRect();
          const sx = (e.clientX - r.left) * (W / r.width) - cx;
          const sy = (e.clientY - r.top) * (H / r.height) - cy;
          let ang = Math.atan2(sy, sx) + Math.PI / 2;
          if (ang < 0) ang += Math.PI * 2;
          const hr = clamp(Math.floor((ang / (Math.PI * 2)) * 24), 0, 23);
          if (hr !== activeHr) { activeHr = hr; draw(); }
        };
        dialHit.addEventListener('pointermove', e => { if (!sweeping && !hoverHeld()) pickFromEvt(e); });
        dialHit.addEventListener('click', e => { stopSweep(); pickFromEvt(e); });
        svg.appendChild(dialHit);

        // Crisp subtitle badge below dial
        svg.appendChild(el('text', { class: 'small', x: cx, y: cy + dialR + 38, 'text-anchor': 'middle' }, subTag));

        // Linked Mon–Sun clickable weekday cadence strip right beneath each dial!
        const stripW = Math.min(dialR * 2.18, stack ? W - 36 : W * 0.41);
        const sx = cx - stripW / 2;
        const barBase = cy + dialR + barOffset;
        const barMaxH = 26;
        const cellW = stripW / 7;
        const peakWd = wdCounts.indexOf(Math.max(...wdCounts));
        svg.appendChild(el('line', { class: 'axis', x1: sx.toFixed(1), y1: barBase, x2: (sx + stripW).toFixed(1), y2: barBase }));

        WDAYS.forEach((dLbl, wd) => {
          const v = wdCounts[wd];
          const bh = (v / maxWd) * barMaxH;
          const bx = sx + wd * cellW + cellW * 0.16;
          const bw = cellW * 0.68;
          const isLock = lockedWd === wd;
          const dim = lockedWd !== null && !isLock;
          if (v > 0) {
            svg.appendChild(el('rect', {
              x: bx.toFixed(1), y: (barBase - bh).toFixed(1), width: bw.toFixed(1), height: Math.max(2, bh).toFixed(1), rx: 2,
              fill: col, opacity: dim ? 0.18 : (isLock ? 1 : 0.78),
              stroke: isLock ? 'var(--fg)' : 'none', 'stroke-width': isLock ? 1.2 : 0,
            }));
          }
          if ((lockedWd === null && wd === peakWd) || isLock) {
            svg.appendChild(el('text', {
              class: (isHome ? 'blue ' : 'amber ') + 'mono small strong',
              x: (sx + (wd + 0.5) * cellW).toFixed(1), y: (barBase - bh - 4).toFixed(1), 'text-anchor': 'middle',
            }, String(v)));
          }
          svg.appendChild(el('text', {
            class: (isLock ? (isHome ? 'blue ' : 'amber ') + 'strong ' : '') + 'mono small',
            x: (sx + (wd + 0.5) * cellW).toFixed(1), y: barBase + 13, 'text-anchor': 'middle',
          }, dLbl.slice(0, stack && W < 360 ? 2 : 3)));
          const hit = el('rect', { class: 'hit', x: (sx + wd * cellW).toFixed(1), y: barBase - barMaxH - 12, width: cellW.toFixed(1), height: barMaxH + 28 });
          hit.addEventListener('click', () => { stopSweep(); lockedWd = lockedWd === wd ? null : wd; draw(); });
          svg.appendChild(hit);
        });
      };

      const narrowHalf = (stack ? W : W / 2) < 320;
      const homeSub = lockedWd !== null
        ? `${WDAYS[lockedWd]} · ${homeOrds.length} home meal${homeOrds.length === 1 ? '' : 's'}`
        : (narrowHalf ? '6–7 pm: 26 · Breakfasts: 0 · Peak Wed' : '6–7 pm peak: 26 · Breakfasts: 0 · Peak: Wed (11)');
      const roadSub = lockedWd !== null
        ? `${WDAYS[lockedWd]} · ${roadOrds.length} road stop${roadOrds.length === 1 ? '' : 's'}`
        : (narrowHalf ? 'Breakfasts: 3/3 · 11a–12p: 11 · Peak Sun' : 'Breakfasts: 3/3 · 11a–12p: 11 · Peak: Sun (12)');

      if (stack) {
        drawClockSide(0, W / 2, cy1, `Home Clock · ${homeOrds.length} meals`, homeSub, hBins, wdHomeAll, 'var(--m-blue)', true);
        svg.appendChild(el('line', { class: 'grid', x1: 18, y1: midY, x2: W - 18, y2: midY }));
        drawClockSide(1, W / 2, cy2, `Road Clock · ${roadOrds.length} stops`, roadSub, rBins, wdRoadAll, 'var(--m-amber)', false);
      } else {
        // Vertical architectural divider + synchronized hour badge between the two dials
        svg.appendChild(el('line', { class: 'grid', x1: (W / 2).toFixed(1), y1: 16, x2: (W / 2).toFixed(1), y2: H - 14 }));
        if (W >= 620) {
          const bw = 44, bh = 20;
          svg.appendChild(el('rect', { x: (W / 2 - bw / 2).toFixed(1), y: (cy1 - bh / 2).toFixed(1), width: bw, height: bh, rx: 10, fill: 'var(--bg)', stroke: 'var(--line-2)', 'stroke-width': 1 }));
          svg.appendChild(el('text', { class: 'mono small strong ink', x: (W / 2).toFixed(1), y: (cy1 + 3.5).toFixed(1), 'text-anchor': 'middle' }, fmtHr(activeHr)));
        }
        drawClockSide(0, W * 0.25, cy1, `Home Clock · ${homeOrds.length} meals`, homeSub, hBins, wdHomeAll, 'var(--m-blue)', true);
        drawClockSide(1, W * 0.75, cy1, `Road Clock · ${roadOrds.length} stops`, roadSub, rBins, wdRoadAll, 'var(--m-amber)', false);
      }

      const hList = hBins[activeHr], rList = rBins[activeHr];
      const dayTag = lockedWd !== null ? `${WDAYS[lockedWd]} only · ` : '';
      const samples = [...hList, ...rList].slice(0, 2).map(o => `${fmtDateShort(o.date)} ${o.city.split(',')[0]} (${fmtMoney(o.spend)})`).join(' · ');
      setReadout(shell.readout,
        `<strong>${dayTag}${fmtHr(activeHr)}</strong> · <span class="blue">Home: ${hList.length}</span> vs. <span class="amber">Road: ${rList.length}</span>`,
        samples || (activeHr >= 23 || activeHr < 7 ? 'Overnight empty corridor (0 meals 11 pm–7 am)' : 'Click any weekday bar below to filter both dials')
      );
    }

    function startSweep() {
      if (sweeping) { stopSweep(); return; }
      lockedWd = null; sweeping = true; activeHr = 7;
      shell.btns.sweep.textContent = '❚❚ Pause';
      shell.btns.sweep.setAttribute('aria-pressed', 'true');
      draw();
      sweepTimer = setInterval(() => {
        activeHr = (activeHr + 1) % 24;
        draw();
        if (activeHr === 23) { stopSweep(); }
      }, reducedMotion ? 340 : 210);
    }

    shell.btns.sweep.addEventListener('click', startSweep);
    bindKeys(shell, d => { stopSweep(); activeHr = (activeHr + d + 24) % 24; draw(); });
    observeWidth(shell.stage, draw);
    draw();

    return {
      announce: shell.announce,
      filterWeekday(wd, focusHr) { stopSweep(); lockedWd = wd; if (focusHr !== undefined) activeHr = focusHr; draw(); },
      startSweep() { if (!sweeping) startSweep(); },
    };
  }

  /* ============================================================================
     FIGURE 1 (#mcd-atlas): All 71 stops in order on a flat map. Play draws the line; the slider walks it by hand.
     ============================================================================ */
  // Albers equal-area for the lower 48, in units of Earth radii.
  const toMap = (() => {
    const r = Math.PI / 180, s1 = Math.sin(29.5 * r), n = (s1 + Math.sin(45.5 * r)) / 2, c = 1 - s1 * s1 + 2 * n * s1;
    const rho = lat => Math.sqrt(c - 2 * n * Math.sin(lat * r)) / n, r0 = rho(38);
    return (lon, lat) => { const a = n * (lon + 96) * r, p = rho(lat); return [p * Math.sin(a), p * Math.cos(a) - r0]; };
  })();
  // Points along the shortest way over the globe, so the long legs bend as a flight would.
  function legPoints(a, b) {
    const r = Math.PI / 180, v = p => [Math.cos(p.lat * r) * Math.cos(p.lon * r), Math.cos(p.lat * r) * Math.sin(p.lon * r), Math.sin(p.lat * r)];
    const A = v(a), B = v(b), w = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1));
    if (w < 1e-6) return [toMap(a.lon, a.lat), toMap(b.lon, b.lat)];
    const k = Math.max(2, Math.ceil(w * 40)), out = [];
    for (let i = 0; i <= k; i++) {
      const p = Math.sin((1 - i / k) * w) / Math.sin(w), q = Math.sin((i / k) * w) / Math.sin(w);
      const x = A[0] * p + B[0] * q, y = A[1] * p + B[1] * q, z = A[2] * p + B[2] * q;
      out.push(toMap(Math.atan2(y, x) / r, Math.atan2(z, Math.hypot(x, y)) / r));
    }
    return out;
  }

  function buildAtlas(fig, data) {
    const shell = makeShell(fig, L('Map of 71 stops', '71 站的地图'), [
      { cls: 'blue', label: L('Near home', '本地') },
      { cls: 'amber', label: L('On the road', '路上') },
    ], [
      { key: 'play', label: L('Play the 71 stops', '播放这 71 站'), cls: 'accent', pressed: false },
      { key: 'zoom', label: L('Zoom to the Northeast', '放大东北部'), pressed: false },
      { key: 'ghosts', label: L('Where my phone said I was', '手机以为我在哪儿'), cls: 'red-act', pressed: false },
    ]);
    const orders = data.orders, N = orders.length, trips = data.trips, wrong = data.mixpanel_orders.filter(m => m.wrong_state);
    const place = s => zhPlace(s), NE = [-81.5, 38.6, -66.8, 46.2], USA = [-124.8, 24.6, -66.9, 49.2];
    // One dot per town. Its home or road colour comes from the orders made there.
    const towns = data.locations.map(l => ({ ...l, at: toMap(l.lon, l.lat), home: orders.some(o => o.city === l.city && o.is_home) }));
    const townOf = new Map(towns.map(t => [t.city, t]));
    const legs = orders.slice(1).map((o, i) => {
      const a = townOf.get(orders[i].city), b = townOf.get(o.city);
      return a === b ? null : { pts: legPoints(a, b), a, b };
    });
    const SHORT = { 'Greater Boston, MA': 'Boston', 'Philadelphia, PA': 'Philadelphia', 'Jersey City, NJ': 'Jersey City', 'Chicago Global HQ, IL': 'Chicago HQ', 'Houston (NASA Pkwy), TX': 'Houston', 'Los Angeles (LAX), CA': 'LAX' };
    const shortName = t => place(SHORT[t.city] || t.city.replace(/, [A-Z]{2}$/, ''));

    let at = N, part = 1, playing = false, raf = 0, last = 0, ghosts = false, picked = null, over = null, trip = null;
    let box = null, want = USA, zoomRaf = 0, W = 0, H = 0;
    const svg = el('svg', { class: 'mcd-chart mcd-map', role: 'img', 'aria-label': L('Map of the United States. A line joins 71 stops in 15 states in order, 23,812 miles, most of them around Boston, Philadelphia and New York', '美国地图。一条线按时间顺序连起 15 个州的 71 站，共 23,812 英里，多数在波士顿、费城和纽约一带') });
    const land = el('g'), lines = el('g'), now = el('path', { class: 'leg now' }), lost = el('g'), dots = el('g'), names = el('g');
    svg.append(land, lines, now, lost, dots, names);
    const states = {};
    for (const [k, rings] of Object.entries(data.shapes ? data.shapes.states : {})) {
      let d = '';
      for (const ring of rings) {
        let x = 0, y = 0;
        for (let i = 0; i < ring.length; i += 2) { x += ring[i]; y += ring[i + 1]; const p = toMap(x / data.shapes.scale, y / data.shapes.scale); d += (i ? 'L' : 'M') + (p[0] * 1000).toFixed(1) + ',' + (p[1] * 1000).toFixed(1); }
        d += 'Z';
      }
      land.appendChild(states[k] = el('path', { class: 'state', d }));
    }
    const pathOf = pts => pts.map((p, i) => (i ? 'L' : 'M') + (p[0] * 1000).toFixed(1) + ',' + (p[1] * 1000).toFixed(1)).join('');
    const legEls = legs.map(l => { if (!l) return null; const e = el('path', { class: 'leg', d: pathOf(l.pts) }); lines.appendChild(e); return e; });
    const lostEls = wrong.map(m => {
      const e = el('path', { class: 'leg lost', d: pathOf(legPoints(m, { lat: m.ip_lat, lon: m.ip_lon })) }), c = el('circle', { class: 'lostdot', r: 4 });
      lost.append(e, c); return { m, e, c, at: toMap(m.ip_lon, m.ip_lat) };
    });
    const dotEls = towns.map(t => {
      const g = el('g', { class: 'town' + (t.home ? ' home' : '') }), c = el('circle', { class: 'dot' });
      g.appendChild(c); dots.appendChild(g); return { t, g, c };
    });
    shell.stage.appendChild(svg);

    // ---- where things are on screen
    const view = b => { // the frame, in map units, that holds a box of longitudes and latitudes
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (let i = 0; i <= 8; i++) for (const lat of [b[1], b[3]]) { const p = toMap(b[0] + (b[2] - b[0]) * i / 8, lat); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      const k = Math.min((W - 16) / (x1 - x0), (H - 16) / (y1 - y0));
      return [(x0 + x1) / 2, (y0 + y1) / 2, k];
    };
    const px = p => [W / 2 + (p[0] - box[0]) * box[2], H / 2 + (p[1] - box[1]) * box[2]];
    function frame() {
      const k = box[2] / 1000, t = `translate(${(W / 2 - box[0] * box[2]).toFixed(2)},${(H / 2 - box[1] * box[2]).toFixed(2)}) scale(${k.toFixed(5)})`;
      for (const g of [land, lines, now]) g.setAttribute('transform', t);
      for (const l of lostEls) { l.e.setAttribute('transform', t); const p = px(l.at); l.c.setAttribute('cx', p[0].toFixed(1)); l.c.setAttribute('cy', p[1].toFixed(1)); }
      paint();
    }
    function go(b, jump) {
      want = b; const to = view(b), from = box || to; cancelAnimationFrame(zoomRaf); zoomRaf = 0;
      if (jump || reducedMotion || !box) { box = to; frame(); return; }
      let t = 0, before = performance.now();
      const step = ts => {
        t = Math.min(1, t + clamp(ts - before, 0, 50) / 420); before = ts;
        const e = t * t * (3 - 2 * t), k = Math.exp(lerp(Math.log(from[2]), Math.log(to[2]), e));
        box = [lerp(from[0], to[0], e), lerp(from[1], to[1], e), k]; frame();
        if (t < 1) zoomRaf = requestAnimationFrame(step);
      };
      zoomRaf = requestAnimationFrame(step);
    }

    // ---- what is drawn so far
    function paint() {
      const seen = orders.slice(0, at), count = new Map(), been = new Set();
      for (const o of seen) { count.set(o.city, (count.get(o.city) || 0) + 1); been.add(o.state); }
      for (const k in states) states[k].classList.toggle('been', been.has(k));
      const focus = over || picked, set = trip ? new Set(trip.cities) : null;
      legEls.forEach((e, i) => {
        if (!e) return; const done = i < at - 1 && !(i === at - 2 && part < 1);
        e.style.display = done ? '' : 'none';
        const l = legs[i], hot = focus ? l.a === focus || l.b === focus : set ? set.has(l.a.city) || set.has(l.b.city) : false;
        e.classList.toggle('hot', hot); e.classList.toggle('dim', !hot && !!(focus || set || ghosts));
      });
      const cur = part < 1 ? legs[at - 2] : null; now.style.display = cur ? '' : 'none';
      if (cur) {
        const f = part * (cur.pts.length - 1), i = Math.floor(f), a = cur.pts[i], b = cur.pts[Math.min(i + 1, cur.pts.length - 1)];
        now.setAttribute('d', pathOf([...cur.pts.slice(0, i + 1), [lerp(a[0], b[0], f - i), lerp(a[1], b[1], f - i)]]));
      }
      lost.style.display = ghosts ? '' : 'none';
      const here = at < N || playing ? townOf.get(orders[at - 1].city) : null, big = Math.min(1, W / 700);
      for (const { t, g, c } of dotEls) {
        const n = count.get(t.city) || 0, p = px(t.at); g.style.display = n && !(t === here && part < 1 && n === 1) ? '' : 'none';
        c.setAttribute('cx', p[0].toFixed(1)); c.setAttribute('cy', p[1].toFixed(1)); c.setAttribute('r', ((3 + 2.3 * Math.sqrt(n)) * (0.75 + 0.25 * big)).toFixed(1));
        g.classList.toggle('hot', t === focus || t === here); g.classList.toggle('dim', !!(ghosts || (focus && t !== focus) || (set && !set.has(t.city))));
      }
      label(count, here, focus, set); tell(been.size, here);
    }
    const FIRST = ['Greater Boston, MA', 'Philadelphia, PA', 'Chicago Global HQ, IL', 'Los Angeles (LAX), CA', 'Houston (NASA Pkwy), TX', 'Douglas, WY', 'Hinckley, MN', 'Calais, ME', 'Jersey City, NJ', 'Virginia Beach, VA'];
    function label(count, here, focus, set) {
      names.innerHTML = ''; const placed = [], rank = t => (t === focus || t === here ? 100 : 0) + (set && set.has(t.city) ? 50 : 0) + (FIRST.includes(t.city) ? 20 - FIRST.indexOf(t.city) : 0) + t.visits / 20;
      const wide = s => [...s].reduce((a, ch) => a + (ch > '\u2e7f' ? 12 : 6.4), 0);
      const put = (txt, p, r, cls, must) => {
        const w = wide(txt); if (p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) return;
        for (const [dx, dy, anchor] of [[r + 4, 4, 'start'], [-r - 4, 4, 'end'], [0, -r - 5, 'middle'], [0, r + 13, 'middle']]) {
          const x = p[0] + dx, y = p[1] + dy, x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2, b = [x0 - 2, y - 11, x0 + w + 2, y + 4];
          if (b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H) continue;
          if (placed.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue;
          placed.push(b); names.appendChild(el('text', { class: 'halo ' + cls, x: x.toFixed(1), y: y.toFixed(1), 'text-anchor': anchor }, txt)); return;
        }
        if (must) { const x = clamp(p[0], w / 2 + 4, W - w / 2 - 4); placed.push([x - w / 2, p[1] - 24, x + w / 2, p[1] - 8]); names.appendChild(el('text', { class: 'halo ' + cls, x: x.toFixed(1), y: (p[1] - 12).toFixed(1), 'text-anchor': 'middle' }, txt)); }
      };
      const shown = towns.filter(t => count.get(t.city)).sort((a, b) => rank(b) - rank(a));
      for (const { c } of dotEls) { const x = +c.getAttribute('cx'), y = +c.getAttribute('cy'), r = +c.getAttribute('r'); if (c.parentNode.style.display !== 'none') placed.push([x - r * .7, y - r * .7, x + r * .7, y + r * .7]); }
      if (ghosts) { for (const t of [...new Set(lostEls.map(l => l.m.ip_label))]) { const l = lostEls.find(x => x.m.ip_label === t); put(place(t.replace(/, [A-Z]{2}$| \(state IP\)$/g, '')), px(l.at), 4, 'red', t === 'San Diego, CA'); } return; }
      const all = box[2] > view(USA)[2] * 1.6;
      for (const t of shown) { const vip = t === focus || t === here; if (vip || all || (FIRST.includes(t.city) && !(W < 460 && ['Calais, ME', 'Jersey City, NJ', 'Hinckley, MN'].includes(t.city)))) put(shortName(t) + (t.visits > 3 && !playing && at === N ? ` ${t.visits}` : ''), px(t.at), +dotEls.find(d => d.t === t).c.getAttribute('r'), vip ? 'ink strong' : '', vip); }
    }

    // ---- the line of words underneath, and the controls
    const row = h('div', 'mcd-scrub-row'), slider = document.createElement('input'), odo = h('span', 'mcd-odo');
    slider.type = 'range'; slider.min = 1; slider.max = N; slider.value = N; slider.setAttribute('aria-label', L('Walk through the 71 stops in order', '按时间顺序走过 71 站'));
    row.append(slider, odo); shell.stage.appendChild(row);
    function tell(nStates, here) {
      const o = orders[at - 1], prev = orders[Math.max(0, at - 2)], mi = part < 1 ? prev.cum_mi + (o.cum_mi - prev.cum_mi) * part : o.cum_mi;
      odo.textContent = L(`${fmtInt(mi)} miles, ${nStates} ${nStates === 1 ? 'state' : 'states'}`, `${fmtInt(mi)} 英里，${nStates} 个州`); slider.value = at;
      slider.setAttribute('aria-valuetext', `${fmtDateL(o.date)}, ${place(o.city)}`);
      const f = over || picked;
      if (f) {
        const note = TOWN_NOTE[f.city], when = f.visits === 1 ? fmtDateL(f.first) : L(`${fmtYM(f.first.slice(0, 7))} to ${fmtYM(f.last.slice(0, 7))}`, `${ymZh(f.first)}到${ymZh(f.last)}`);
        setReadout(shell.readout, `<strong>${escHtml(place(f.city))}</strong> · ${L(`${f.visits} ${f.visits === 1 ? 'visit' : 'visits'}, ${fmtMoney(f.spend)}`, `${f.visits} 次，${fmtMoney(f.spend)}`)}${note ? ` · ${L(note[0], note[1])}` : ''}`, when);
      } else if (trip) setReadout(shell.readout, `<strong>${L(TRIP[trip.key][0], TRIP[trip.key][1])}</strong> · ${L(TRIP[trip.key][2], TRIP[trip.key][3])}`, '');
      else if (ghosts) setReadout(shell.readout, L('Each red line runs from the restaurant to where Mixpanel put my phone. <strong>13 of 33 visits</strong> landed in the wrong state.', '每条红线从餐厅出发，连到 Mixpanel 以为我手机所在的地方。<strong>33 次里有 13 次</strong>连州都错了。'), L('Furthest off: 2,579 miles', '最远偏了 2,579 英里'));
      else setReadout(shell.readout, `<strong>${L(`Stop ${at}`, `第 ${at} 站`)}: ${escHtml(place(o.city))}</strong>`.replace(window.zhT ? ': ' : '\0', '：'), `${fmtDateL(o.date)} · ${fmtMoney(o.spend)}`);
    }
    const press = (k, on) => shell.btns[k].setAttribute('aria-pressed', on ? 'true' : 'false');
    function stop() { cancelAnimationFrame(raf); raf = 0; playing = false; part = 1; shell.btns.play.textContent = L('Play the 71 stops', '播放这 71 站'); press('play', false); }
    const clear = () => { over = picked = trip = null; ghosts = false; press('ghosts', false); };
    const zoomed = b => { press('zoom', b === NE); shell.btns.zoom.textContent = b === USA ? L('Zoom to the Northeast', '放大东北部') : L('See the whole map', '看整张地图'); };
    function play() {
      if (playing) { stop(); paint(); return; }
      stop(); clear(); if (want !== USA && want !== NE) { go(USA); zoomed(USA); }
      if (at >= N) at = 1;
      playing = true; shell.btns.play.textContent = L('Pause', '暂停'); press('play', true); last = performance.now(); let wait = 260; part = 1; paint();
      const step = ts => {
        if (!playing) return; const dt = clamp(ts - last, 0, 60); last = ts;
        if (wait > 0) wait -= dt;
        else if (part >= 1) {
          if (at >= N) { stop(); paint(); shell.announce(); return; }
          at += 1; part = legs[at - 2] && !reducedMotion ? 0 : 1; if (part === 1) wait = 45; paint();
        } else { // a long leg takes longer, up to about a second
          part = Math.min(1, part + dt / (90 + Math.sqrt(orders[at - 1].hop_mi) * 11)); if (part === 1) wait = 45; paint();
        }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }
    shell.btns.play.addEventListener('click', play);
    shell.btns.zoom.addEventListener('click', () => { const b = want === USA ? NE : USA; trip = null; go(b); zoomed(b); });
    shell.btns.ghosts.addEventListener('click', () => { const on = !ghosts; stop(); clear(); at = N; ghosts = on; press('ghosts', on); if (on && want !== USA) { go(USA); zoomed(USA); } paint(); });
    slider.addEventListener('input', () => { stop(); clear(); at = clamp(parseInt(slider.value, 10) || 1, 1, N); paint(); });
    bindKeys(shell, d => { stop(); clear(); at = clamp(at + d, 1, N); paint(); });
    const near = (e, reach) => {
      const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * (W / (r.width || W)), y = (e.clientY - r.top) * (H / (r.height || H)); let best = null, bd = reach;
      for (const { t, g, c } of dotEls) { if (g.style.display === 'none') continue; const d = Math.hypot(x - c.getAttribute('cx'), y - c.getAttribute('cy')) - c.getAttribute('r') * .6; if (d < bd) { bd = d; best = t; } }
      return best;
    };
    svg.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || playing || ghosts || hoverHeld()) return; const t = near(e, 12); if (t !== over) { over = t; paint(); } });
    svg.addEventListener('pointerleave', () => { if (over) { over = null; paint(); } });
    svg.addEventListener('click', e => { const t = near(e, 24); stop(); const same = t && t === picked; clear(); picked = same ? null : t; paint(); shell.announce(); });

    const size = () => { W = stageW(shell.stage); H = Math.round(Math.min(W * (W < 520 ? .74 : .62), 500)); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); box = null; go(want, true); };
    observeWidth(shell.stage, size); size();
    return {
      announce: shell.announce,
      focusTrip(key) {
        stop(); clear(); at = N; trip = trips.find(t => t.key === key) || null; if (!trip) return;
        const ts = trip.cities.map(c => townOf.get(c)).filter(Boolean), lo = ts.map(t => t.lon), la = ts.map(t => t.lat), m = ts.length > 3 ? 1 : 3.5;
        go([Math.min(...lo) - m, Math.min(...la) - m * .7, Math.max(...lo) + m, Math.max(...la) + m * .7]); zoomed(null);
      },
      focusGhosts() { if (!ghosts) shell.btns.ghosts.click(); },
      startPlay() { if (!playing) play(); },
    };
  }
  const TOWN_NOTE = {
    'Philadelphia, PA': ['the city’s soda tax shows up in every order’s points', '每一单的积分里都看得出这座城市的汽水税'],
    'Greater Boston, MA': ['seven restaurants, shown as one dot', '七家餐厅，合成一个点'],
    'Manhattan, NY': ['the first order, June 20, 2024', '第一单在这里，2024年6月20日'],
    'Los Angeles (LAX), CA': ['the only one McDonald’s runs itself', '唯一一家麦当劳直营店'],
    'Chicago Global HQ, IL': ['Chocolate Hazelnut McPops from the Spanish menu', '点了西班牙菜单上的巧克力榛子 McPops'],
  };
  const TRIP = {
    maine: ['Maine and the White Mountains', '缅因州和白山', 'two stops on July 12: Gorham at 8:59 am, North Conway at 3:15 pm', '7 月 12 日一天两站：8:59 在戈勒姆，15:15 在北康韦'],
    chicago: ['Chicago, February 15, 2026', '芝加哥，2026年2月15日', 'the restaurant at McDonald’s headquarters, after 75 days without an order', '麦当劳总部的餐厅，之前 75 天一单都没有'],
    lax: ['Near LAX, October 13–15, 2026', 'LAX 附近，2026年10月13–15日', 'four visits in three days', '三天去了四次'],
  };

  /* ============================================================================
     FIGURE 4 (#mcd-menu): Wide Interactive Architectural Serving Tray
     ============================================================================ */
  function buildMenu(fig, data) {
    const shell = makeShell(fig, 'Serving tray by product category', [
      { cls: 'blue', label: 'Core quartet' },
      { cls: 'teal', label: '$5 Meal pair (16:16)' },
      { cls: 'amber', label: 'Breakfast & rare' },
      { cls: 'red', label: 'Restaurant Ops (17×)' },
    ], [
      { key: 'd365', label: '365d', pressed: true },
      { key: 'd90', label: '90d', pressed: false },
      { key: 'd30', label: '30d', pressed: false },
    ]);

    const cats = data.menu.categories;
    const catByName = new Map(cats.map(c => [c.name, c]));
    const TRAY_ORDER = [
      'Carbonated Soft Drinks', 'McDonalds French Fries', 'McDoubles', 'Cross Menu Product Bundles',
      'Chicken McNuggets', 'Dips / Sauces', 'McFlurries', 'McMuffins', 'Hash Browns', 'McPops', 'Restaurant Operations',
    ];
    let winKey = 'd365', selectedCat = 'Chicken McNuggets';

    const svg = el('svg', { class: 'mcd-chart', role: 'img', 'aria-label': 'Tray of 11 categories. In 365 days: 29 drinks, 28 fries, 27 McNuggets, 27 dips, 16 McDoubles and 16 bundles' });
    shell.stage.appendChild(svg);

    const PAIRS = {
      'Chicken McNuggets': 'Dips / Sauces', 'Dips / Sauces': 'Chicken McNuggets',
      'McDoubles': 'Cross Menu Product Bundles', 'Cross Menu Product Bundles': 'McDoubles',
      'McMuffins': 'Hash Browns', 'Hash Browns': 'McMuffins',
    };

    function draw() {
      const W = stageW(shell.stage), narrow = W < 540, tight = W < 320;
      const vw = narrow ? 390 : 680, vh = narrow ? 354 : 346;
      svg.innerHTML = '';
      svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
      svg.style.setProperty('--label', `${Math.max(11, (11 * vw) / W).toFixed(1)}px`);

      svg.appendChild(el('rect', { x: 8, y: 8, width: vw - 16, height: vh - 16, rx: 18, fill: 'var(--bg)', stroke: 'var(--line-2)', 'stroke-width': 1.5 }));
      svg.appendChild(el('rect', { x: 20, y: 20, width: vw - 40, height: vh - 40, rx: 10, fill: 'var(--m-paper)', stroke: 'var(--line)', 'stroke-dasharray': '4 3' }));

      svg.appendChild(el('text', { class: 'mono small', x: 32, y: 36 }, `MY ${winKey.slice(1)}-DAY SERVING TRAY${tight ? '' : ' · CLICK ANY ITEM'}`));
      if (!narrow) svg.appendChild(el('text', { class: 'mono small', x: vw - 32, y: 36, 'text-anchor': 'end' }, 'AVG 3.3 ITEMS / ORDER · 73.1% MARGIN'));

      const maxWin = winKey === 'd365' ? 29 : winKey === 'd90' ? 10 : 2;
      const pos = narrow ? {
        drink: [60, 86], fries: [138, 86], mcdouble: [222, 86], bundle: [328, 86],
        nuggets: [96, 182], dips: [222, 182], mcflurry: [324, 182],
        mcmuffin: [64, 278], hashbrown: [164, 278], mcpops: [256, 278], ops: [334, 278],
      } : {
        drink: [98, 88], fries: [236, 88], mcdouble: [404, 88], bundle: [568, 88],
        nuggets: [152, 184], dips: [352, 184], mcflurry: [552, 184],
        mcmuffin: [98, 278], hashbrown: [256, 278], mcpops: [426, 278], ops: [576, 278],
      };

      const pairedWith = PAIRS[selectedCat] || null;
      const hasPairFocus = pairedWith !== null;
      const tether = (a, b, lbl, col, active) => {
        const pad = narrow ? 22 : 31;
        const pw = 44;
        svg.appendChild(el('line', { x1: a[0] + pad, y1: a[1], x2: b[0] - pad, y2: b[1], stroke: col, 'stroke-width': active ? 2.2 : 1.3, 'stroke-dasharray': '4 3', opacity: active ? 0.96 : 0.38 }));
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        svg.appendChild(el('rect', { x: mx - pw / 2, y: my - 8, width: pw, height: 16, rx: 8, fill: 'var(--bg)', stroke: col, 'stroke-width': active ? 1.5 : 0.9 }));
        svg.appendChild(el('text', { class: 'mono small', x: mx, y: my + 3, 'text-anchor': 'middle', style: `fill:${col};font-weight:600` }, lbl));
      };
      tether(pos.nuggets, pos.dips, `${catByName.get('Chicken McNuggets')[winKey]}:${catByName.get('Dips / Sauces')[winKey]}`, 'var(--m-blue)', selectedCat === 'Chicken McNuggets' || selectedCat === 'Dips / Sauces');
      tether(pos.mcdouble, pos.bundle, `${catByName.get('McDoubles')[winKey]}:${catByName.get('Cross Menu Product Bundles')[winKey]}`, 'var(--m-teal)', selectedCat === 'McDoubles' || selectedCat === 'Cross Menu Product Bundles');
      tether(pos.mcmuffin, pos.hashbrown, `${catByName.get('McMuffins')[winKey]}:${catByName.get('Hash Browns')[winKey]}`, 'var(--m-amber)', selectedCat === 'McMuffins' || selectedCat === 'Hash Browns');

      const addItem = (catName, xy, col, drawIcon, shortLbl) => {
        const c = catByName.get(catName) || { d365: 0, d90: 0, d30: 0 };
        const val = c[winKey];
        const sel = selectedCat === catName;
        const isPair = pairedWith === catName;
        const baseR = narrow ? 18 : 22;
        const r = baseR + (val > 0 ? Math.sqrt(val / maxWin) * (narrow ? 4 : 7) : -2);
        const dim = (val === 0 && !sel) ? 0.34 : (hasPairFocus && !sel && !isPair ? 0.62 : 1);
        const g = el('g', {
          class: 'mcd-tray-item',
          transform: `translate(${xy[0]},${xy[1]}) scale(${sel ? 1.09 : 1})`,
          opacity: dim,
        });
        // Subtle architectural plate drop shadow
        g.appendChild(el('circle', { cx: 0, cy: 2.5, r: r.toFixed(1), fill: 'var(--fg)', opacity: sel ? 0.08 : 0.035 }));
        g.appendChild(el('circle', { cx: 0, cy: 0, r: r.toFixed(1), fill: sel ? col : 'var(--bg)', 'fill-opacity': sel ? 0.13 : 0.9, stroke: sel || isPair ? col : 'var(--line)', 'stroke-width': sel ? 2 : (isPair ? 1.5 : 0.9) }));

        const frac = clamp(val / maxWin, 0, 0.999);
        if (frac > 0.01) {
          const a0 = -Math.PI / 2, a1 = a0 + frac * Math.PI * 2;
          const x0 = Math.cos(a0) * (r + 3), y0 = Math.sin(a0) * (r + 3);
          const x1 = Math.cos(a1) * (r + 3), y1 = Math.sin(a1) * (r + 3);
          g.appendChild(el('path', {
            d: `M${x0.toFixed(1)},${y0.toFixed(1)} A${(r + 3).toFixed(1)},${(r + 3).toFixed(1)} 0 ${frac > 0.5 ? 1 : 0} 1 ${x1.toFixed(1)},${y1.toFixed(1)}`,
            fill: 'none', stroke: col, 'stroke-width': sel ? 2.8 : 2, 'stroke-linecap': 'round', opacity: sel ? 1 : 0.72,
          }));
        }
        drawIcon(g, col);
        g.appendChild(el('text', { class: 'small strong halo', x: 0, y: (r + 14).toFixed(1), 'text-anchor': 'middle', style: sel ? `fill:${col}` : '' }, tight ? shortLbl : `${shortLbl} (${val})`));
        g.addEventListener('click', () => { selectedCat = catName; draw(); });
        const hover = e => { if (e.pointerType !== 'touch' && !hoverHeld() && selectedCat !== catName) { selectedCat = catName; draw(); } };
        g.addEventListener('pointerenter', hover);
        g.addEventListener('pointermove', hover);
        svg.appendChild(g);
      };

      addItem('Carbonated Soft Drinks', pos.drink, 'var(--m-blue)', (g, col) => {
        g.appendChild(el('path', { d: 'M-10,-11 L10,-11 L7.5,14 L-7.5,14 Z', fill: col, 'fill-opacity': 0.22, stroke: col, 'stroke-width': 1.6 }));
        g.appendChild(el('line', { x1: -12, y1: -11, x2: 12, y2: -11, stroke: col, 'stroke-width': 2 }));
        g.appendChild(el('path', { d: 'M2,-11 L5,-21 L11,-22', fill: 'none', stroke: col, 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
      }, 'Drinks');

      addItem('McDonalds French Fries', pos.fries, 'var(--m-blue)', (g, col) => {
        for (const fx of [-8, -4, 0, 4, 8]) g.appendChild(el('rect', { x: fx - 1.5, y: -18 + Math.abs(fx) * 0.4, width: 3, height: 14, rx: 1, fill: 'var(--m-amber)', opacity: 0.88 }));
        g.appendChild(el('path', { d: 'M-12,-6 Q0,-1 12,-6 L9,14 L-9,14 Z', fill: col, 'fill-opacity': 0.22, stroke: col, 'stroke-width': 1.6 }));
      }, 'Fries');

      addItem('McDoubles', pos.mcdouble, 'var(--m-teal)', (g, col) => {
        g.appendChild(el('path', { d: 'M-14,-2 A14,10 0 0 1 14,-2 Z', fill: col, 'fill-opacity': 0.25, stroke: col, 'stroke-width': 1.5 }));
        g.appendChild(el('rect', { x: -15, y: 0, width: 30, height: 4, rx: 2, fill: 'var(--m-amber)', opacity: 0.85 }));
        g.appendChild(el('rect', { x: -15, y: 5.5, width: 30, height: 4, rx: 2, fill: col, opacity: 0.7 }));
        g.appendChild(el('rect', { x: -13, y: 11, width: 26, height: 4.5, rx: 2, fill: col, 'fill-opacity': 0.22, stroke: col, 'stroke-width': 1.3 }));
      }, 'McDoubles');

      addItem('Cross Menu Product Bundles', pos.bundle, 'var(--m-teal)', (g, col) => {
        g.appendChild(el('rect', { x: -14, y: -12, width: 28, height: 24, rx: 5, fill: col, 'fill-opacity': 0.16, stroke: col, 'stroke-width': 1.6, 'stroke-dasharray': '3 2' }));
        g.appendChild(el('text', { class: 'mono strong', x: 0, y: 4, 'text-anchor': 'middle', style: `fill:${col};font-size:13.5px` }, '$5'));
      }, 'Bundles');

      addItem('Chicken McNuggets', pos.nuggets, 'var(--m-blue)', (g, col) => {
        g.appendChild(el('rect', { x: -15, y: -11, width: 30, height: 22, rx: 4, fill: col, 'fill-opacity': 0.2, stroke: col, 'stroke-width': 1.6 }));
        for (const [nx, ny] of [[-6, -4], [4, -4], [-4, 4.5], [6, 4]]) g.appendChild(el('ellipse', { cx: nx, cy: ny, rx: 4.2, ry: 3, fill: 'var(--m-amber)', opacity: 0.85 }));
      }, 'McNuggets');

      addItem('Dips / Sauces', pos.dips, 'var(--m-blue)', (g, col) => {
        g.appendChild(el('path', { d: 'M-12,-6 L12,-6 L9,9 L-9,9 Z', fill: col, 'fill-opacity': 0.25, stroke: col, 'stroke-width': 1.6 }));
        g.appendChild(el('ellipse', { cx: 0, cy: -6, rx: 12, ry: 3.8, fill: 'var(--m-amber)', opacity: 0.72, stroke: col, 'stroke-width': 1.2 }));
      }, 'Dips');

      addItem('McFlurries', pos.mcflurry, 'var(--m-amber)', (g, col) => {
        g.appendChild(el('path', { d: 'M-9,-7 L9,-7 L7,13 L-7,13 Z', fill: col, 'fill-opacity': 0.2, stroke: col, 'stroke-width': 1.5 }));
        g.appendChild(el('path', { d: 'M-8,-7 C-5,-16 5,-16 8,-7', fill: 'none', stroke: col, 'stroke-width': 1.8 }));
        g.appendChild(el('line', { x1: 3, y1: -18, x2: 1, y2: 9, stroke: 'var(--fg)', 'stroke-width': 1.6 }));
      }, 'McFlurry');

      addItem('McMuffins', pos.mcmuffin, 'var(--m-amber)', (g, col) => {
        g.appendChild(el('circle', { cx: 0, cy: 0, r: 11, fill: col, 'fill-opacity': 0.2, stroke: col, 'stroke-width': 1.5 }));
        g.appendChild(el('circle', { cx: 0, cy: 0, r: 4.5, fill: 'var(--m-amber)', opacity: 0.9 }));
      }, 'McMuffin');

      addItem('Hash Browns', pos.hashbrown, 'var(--m-amber)', (g, col) => {
        g.appendChild(el('rect', { x: -12, y: -8, width: 24, height: 16, rx: 5, fill: col, 'fill-opacity': 0.24, stroke: col, 'stroke-width': 1.5 }));
        g.appendChild(el('line', { x1: -6, y1: -2, x2: 6, y2: -2, stroke: col, 'stroke-width': 1.2 }));
        g.appendChild(el('line', { x1: -4, y1: 3, x2: 4, y2: 3, stroke: col, 'stroke-width': 1.2 }));
      }, 'Hash Brown');

      addItem('McPops', pos.mcpops, 'var(--m-amber)', (g, col) => {
        for (const [px, py] of [[-5.5, 3], [5.5, 3], [0, -5]]) g.appendChild(el('circle', { cx: px, cy: py, r: 5, fill: col, 'fill-opacity': 0.3, stroke: col, 'stroke-width': 1.4 }));
      }, 'McPops');

      addItem('Restaurant Operations', pos.ops, 'var(--m-red)', (g, col) => {
        g.appendChild(el('rect', { x: -15, y: -12, width: 30, height: 24, rx: 2, fill: col, 'fill-opacity': 0.14, stroke: col, 'stroke-width': 1.5, 'stroke-dasharray': '2.5 2' }));
        g.appendChild(el('text', { class: 'mono small strong', x: 0, y: 4, 'text-anchor': 'middle', style: `fill:${col}` }, 'OPS'));
      }, narrow ? 'Ops' : 'Rest. Ops');

      const cur = catByName.get(selectedCat) || cats[0];
      setReadout(shell.readout, `<strong>${escHtml(cur.name)}</strong> · ${cur.d365} order${cur.d365 === 1 ? '' : 's'} (365d), ${cur.d90} (90d), ${cur.d30} (30d)`, `<span class="ink">${escHtml(cur.note)}</span>`);
    }

    for (const k of ['d365', 'd90', 'd30']) {
      shell.btns[k].addEventListener('click', () => {
        winKey = k;
        for (const x of ['d365', 'd90', 'd30']) shell.btns[x].setAttribute('aria-pressed', x === k ? 'true' : 'false');
        draw();
      });
    }
    bindKeys(shell, d => {
      const idx = TRAY_ORDER.indexOf(selectedCat);
      selectedCat = TRAY_ORDER[(idx + d + TRAY_ORDER.length) % TRAY_ORDER.length];
      draw();
    });
    observeWidth(shell.stage, draw);
    draw();

    return { announce: shell.announce, selectCat(name) { winKey = 'd365'; for (const x of ['d365', 'd90', 'd30']) shell.btns[x].setAttribute('aria-pressed', x === 'd365' ? 'true' : 'false'); selectedCat = name; draw(); } };
  }

  /* ============================================================================
     FIGURE 5 (#mcd-deals): Drag-Scrubbable 30-Month Coupon Staircase + Perforated Ticket
     ============================================================================ */
  function buildDeals(fig, data) {
    const shell = makeShell(fig, 'Monthly coupon tiers', [
      { cls: 'teal', label: 'Band A: 50%→40%' },
      { cls: 'blue', label: 'Band B: 40%→30%' },
      { cls: 'red', label: 'Visits (H/M = −10pp)' },
    ], [
      { key: 'sweep', label: '▶ Sweep 30m', cls: 'accent', pressed: false },
    ]);

    const bau = data.bau_months;
    let activeM = bau.length - 2, sweeping = false, sweepTimer = 0, scrubbing = false, pressM = 0;

    const strip = h('div', 'mcd-coupon-strip');
    const svg = el('svg', { class: 'mcd-chart', role: 'img', 'aria-label': 'Discounts by month. McFlurry and 10-piece offers fall from 50% to 40% off, and 6-piece and 20-piece offers from 40% to 30%' });
    shell.stage.append(strip, svg);

    function stopSweep() { sweeping = false; clearInterval(sweepTimer); shell.btns.sweep.textContent = '▶ Sweep 30m'; shell.btns.sweep.setAttribute('aria-pressed', 'false'); }

    function draw() {
      const W = stageW(shell.stage), narrow = W < 520, H = narrow ? 298 : 316;
      svg.innerHTML = ''; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

      const ml = 42, mr = 14, mt = 14, mb = 26, pw = W - ml - mr;
      const step = pw / bau.length, xAt = i => ml + (i + 0.5) * step;
      const bA0 = mt + 14, bAH = 74, bB0 = bA0 + bAH + 28, bBH = 74, v0 = bB0 + bBH + 22, vH = H - mb - v0;

      const drawBand = (y0, bh, title, pHi, pLo, series, strokeCls, colVar) => {
        svg.appendChild(el('text', { class: 'title', x: ml, y: y0 - 4 }, title));
        bau.forEach((m, i) => {
          if (m.tier === 'LOW' || m.tier === 'H/M') svg.appendChild(el('rect', { class: 'zone-band ' + (m.tier === 'LOW' ? 'lo' : 'hi'), x: (ml + i * step).toFixed(1), y: y0, width: (step + 0.5).toFixed(1), height: bh }));
        });
        for (const p of [pHi, pLo]) {
          const yy = y0 + (p === pHi ? 14 : bh - 12);
          svg.appendChild(el('line', { class: 'grid', x1: ml, y1: yy, x2: ml + pw, y2: yy }));
          svg.appendChild(el('text', { class: 'mono small', x: ml - 6, y: yy + 3.5, 'text-anchor': 'end' }, `${p}%`));
        }
        const yOf = p => y0 + 14 + ((pHi - p) / (pHi - pLo)) * (bh - 26);
        let d = '', prevY = null;
        bau.forEach((m, i) => {
          const val = series(m);
          if (val == null || val > pHi || val < pLo) { prevY = null; return; }
          const cx = xAt(i), cy = yOf(val);
          d += prevY === null ? `M${cx.toFixed(1)},${cy.toFixed(1)}` : `H${cx.toFixed(1)}V${cy.toFixed(1)}`;
          prevY = cy;
        });
        if (d) svg.appendChild(el('path', { class: `line ${strokeCls}`, d }));
        bau.forEach((m, i) => {
          const val = series(m); if (val == null || val > pHi || val < pLo) return;
          svg.appendChild(el('circle', { cx: xAt(i).toFixed(1), cy: yOf(val).toFixed(1), r: i === activeM ? 5 : 3.2, fill: i === activeM ? colVar : 'var(--bg)', stroke: colVar, 'stroke-width': 1.8 }));
        });
      };

      drawBand(bA0, bAH, narrow ? 'Band A · McFlurry & 10pc (50%→40%)' : 'Band A · McFlurry & 10pc Nuggets (50% → 40%)', 50, 40, m => m.nug10 || m.mcflurry, 'teal', 'var(--m-teal)');
      drawBand(bB0, bBH, narrow ? 'Band B · 20pc & 6pc (40%→30%)' : 'Band B · 20pc & DBC / 6pc Nuggets (40% → 30%)', 40, 30, m => m.dbc6 || m.nug20, 'blue', 'var(--m-blue)');

      // Crisp inline callout on desktop for the two 0-visit +10pp reprieves (Nov '25 & Mar '26)
      if (!narrow) {
        const mar26 = bau.findIndex(m => m.m === '2026-03');
        if (mar26 >= 0) {
          svg.appendChild(el('text', { class: 'teal small halo', x: (xAt(mar26 + 1) + 9).toFixed(1), y: bB0 + 42 }, '0 visits → +10pp back'));
        }
      }

      svg.appendChild(el('text', { class: 'small', x: ml, y: v0 - 4 }, narrow ? 'Monthly visits (red = H/M · teal = LOW)' : 'Monthly visits (crimson = H/M tier · teal = LOW tier)'));
      svg.appendChild(el('line', { class: 'axis', x1: ml, y1: v0 + vH, x2: ml + pw, y2: v0 + vH }));
      bau.forEach((m, i) => {
        const bw = Math.max(4, step - 3.5), bh = (m.orders / 6) * (vH - 4);
        if (m.orders > 0) svg.appendChild(el('rect', { class: 'bar ' + (m.tier === 'H/M' ? 'red' : m.tier === 'LOW' ? 'teal' : 'soft'), x: (ml + i * step + (step - bw) / 2).toFixed(1), y: (v0 + vH - bh).toFixed(1), width: bw.toFixed(1), height: Math.max(2, bh).toFixed(1), rx: 1.2, opacity: i === activeM ? 1 : 0.82 }));
        const tickEvery = narrow ? 8 : 4;
        if ((i % tickEvery === 0 && i < bau.length - (narrow ? 6 : 3)) || i === bau.length - 1) {
          svg.appendChild(el('text', { class: 'mono small', x: xAt(i).toFixed(1), y: H - 8, 'text-anchor': i === bau.length - 1 ? 'end' : 'middle' }, fmtYMShort(m.m)));
        }
      });

      const curX = xAt(activeM);
      svg.appendChild(el('line', { class: 'cursor', x1: curX.toFixed(1), y1: bA0, x2: curX.toFixed(1), y2: v0 + vH }));

      // Full-plot hover + drag scrubber
      const hit = el('rect', { class: 'hit', x: ml, y: bA0, width: pw, height: H - mb - bA0 });
      const idxFromEvt = e => {
        const r = svg.getBoundingClientRect();
        return clamp(Math.floor(((e.clientX - r.left) * (W / r.width) - ml) / step), 0, bau.length - 1);
      };
      hit.addEventListener('pointerdown', e => { stopSweep(); scrubbing = true; pressM = activeM; hit.setPointerCapture(e.pointerId); activeM = idxFromEvt(e); draw(); });
      hit.addEventListener('pointermove', e => { if (!sweeping && (scrubbing || (e.pointerType === 'mouse' && !hoverHeld()))) { const i = idxFromEvt(e); if (i !== activeM) { activeM = i; draw(); } } });
      hit.addEventListener('pointerup', () => { scrubbing = false; });
      hit.addEventListener('pointercancel', () => { if (scrubbing) { scrubbing = false; activeM = pressM; draw(); } });
      svg.appendChild(hit);

      const m = bau[activeM];
      const isHM = m.tier === 'H/M', isLow = m.tier === 'LOW';
      const LABELS = { '10pc Nuggets': '10pc McNuggets', '20pc Nuggets': '20pc McNuggets' };
      const offer = ['10pc Nuggets', 'McFlurry', 'DBC / 6pc Nuggets', '20pc Nuggets']
        .map(it => (m.offers || []).find(o => o.item === it && o.pct)).find(Boolean) || null;
      const title = offer ? `${offer.pct}% off ${LABELS[offer.item] || offer.item}` : 'No offer';
      const tierNote = isHM ? '10pp LESS THAN LOW' : isLow ? 'MAX BASELINE DISCOUNT' : offer ? 'EARLY COHORT' : '';
      strip.className = 'mcd-coupon-strip ' + (isHM ? 'is-hm' : isLow ? 'is-low' : '');
      strip.innerHTML = `
        <div class="c-left">
          <span class="c-eye">${fmtYM(m.m)} · TIER ${escHtml(m.tier || '—')} · ${m.orders} VISIT${m.orders === 1 ? '' : 'S'}</span>
          <span class="c-title">${escHtml(title)}</span>
          <span class="c-slug">${offer ? escHtml(offer.slug) : 'No segmented offer in the export this month'}</span>
        </div>
        <div class="c-right">
          <span class="c-num">${offer ? offer.pct + '%' : '—'}</span>
          <span class="c-delta">${tierNote}</span>
        </div>`;
      setReadout(shell.readout, `<strong>${fmtYM(m.m)}</strong> · Tier <span class="${isHM ? 'red' : 'teal'}">${escHtml(m.tier || '—')}</span> · ${m.orders} visit${m.orders === 1 ? '' : 's'}`, isHM ? '<span class="red">40% / 30%, 10pp less than LOW</span>' : offer ? '<span class="teal">50% / 40% baseline</span>' : 'No segmented offer');
    }

    shell.btns.sweep.addEventListener('click', () => {
      if (sweeping) { stopSweep(); return; }
      sweeping = true; activeM = 0; shell.btns.sweep.textContent = '❚❚ Pause'; shell.btns.sweep.setAttribute('aria-pressed', 'true');
      draw();
      sweepTimer = setInterval(() => {
        activeM += 1;
        if (activeM >= bau.length) { activeM = bau.length - 1; draw(); stopSweep(); return; }
        draw();
      }, reducedMotion ? 220 : 135);
    });
    bindKeys(shell, d => { stopSweep(); activeM = clamp(activeM + d, 0, bau.length - 1); draw(); });
    observeWidth(shell.stage, draw);
    draw();

    return {
      announce: shell.announce,
      jumpMonth(ym) { stopSweep(); const i = bau.findIndex(x => x.m === ym); if (i >= 0) { activeM = i; draw(); } },
      startSweep() { if (!sweeping) shell.btns.sweep.click(); },
    };
  }

  /* ============================================================================
     FIGURE 6 (#mcd-kiosk): Clickable Wireframe iPhone + Directional Dual-Lane Oscilloscope
     ============================================================================ */
  function buildKiosk(fig, data) {
    const shell = makeShell(fig, 'Phone and server events in four sessions', [
      { cls: 'blue', label: 'iPhone event' },
      { cls: 'amber', label: 'mParticle server' },
      { cls: 'red', label: 'Error / overflow' },
      { cls: 'teal', label: 'Purchase' },
    ], [
      { key: 'play', label: '▶ Play session', cls: 'accent', pressed: false },
    ]);

    const sessions = data.sessions;
    let activeSess = 0, curStep = 0, playing = false, timer = 0;
    const SESSION_CALLOUTS = {
      '2026-11-10': { tag: 'error', lbl: 'Error 41484 (Googleplus)' },
      '2026-04-08': { tag: 'bug', lbl: '1,580,000 cal · Order #−1766604922' },
      '2026-08-30': { tag: 'bug', lbl: '2,150,000 cal → bailed to kiosk' },
      '2026-10-13': { tag: 'warn', lbl: '4× remove_from_cart in 6s' },
    };

    shell.subpills.hidden = false;
    const pBtns = sessions.map((s, idx) => {
      const b = h('button', '', s.title);
      b.type = 'button'; b.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');
      b.addEventListener('click', () => selectSession(idx));
      shell.subpills.appendChild(b);
      return b;
    });

    const split = h('div', 'mcd-kiosk-grid');
    const phone = h('div', 'mcd-phone');
    const laneWrap = h('div', '');
    const laneSvg = el('svg', { class: 'mcd-chart', role: 'img', 'aria-label': 'Session events in order on two lanes, iPhone above and server below' });
    const scRow = h('div', 'mcd-scrub-row');
    const slider = document.createElement('input');
    slider.type = 'range'; slider.min = 0; slider.max = 10; slider.value = 0;
    slider.setAttribute('aria-label', 'Scrub session event step');
    const scLbl = h('span', '', '');
    scRow.append(slider, scLbl);
    laneWrap.append(laneSvg, scRow);
    split.append(phone, laneWrap);
    shell.stage.appendChild(split);

    function renderPhone(sess, stepObj) {
      const cls = (stepObj.tag === 'error' || stepObj.tag === 'bug') ? 'is-error' : stepObj.tag === 'pay' ? 'is-pay' : stepObj.tag === 'scan' ? 'is-scan' : '';
      const badge = stepObj.tag === 'error' ? 'ERROR 41484 / CART' : stepObj.tag === 'bug' ? 'OVERFLOW / CAL BUG' : stepObj.tag === 'pay' ? 'MCFLOW PURCHASE' : stepObj.tag === 'scan' ? 'KIOSK QR CODE' : stepObj.lane === 'server' ? 'MPARTICLE SERVER' : 'MCDONALD’S iOS';
      let extra = '';
      if (stepObj.tag === 'scan') {
        const pat = [1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1];
        extra = `<div class="mcd-phone-qr" aria-hidden="true">${pat.map(b => `<i class="${b ? '' : 'w'}"></i>`).join('')}</div>`;
      } else if (sess.id === '2026-04-08' && stepObj.tag === 'bug') {
        extra = `<div class="mcd-phone-detail" style="color:var(--m-red);font-weight:600">Order # −1766604922 (int32!)</div>`;
      }
      phone.innerHTML = `
        <div class="mcd-phone-notch"></div>
        <div class="mcd-phone-status"><span>${escHtml(stepObj.ts)}</span><span>v${escHtml(sess.app_version || '26.x')}</span></div>
        <div class="mcd-phone-screen ${cls}" title="Click screen to step forward">
          <span class="mcd-phone-badge">${badge}</span>
          <div class="mcd-phone-ev">${escHtml(stepObj.ev)}</div>
          <div class="mcd-phone-detail">${escHtml(stepObj.detail || sess.key_moment)}</div>
          ${extra}
          <div class="mcd-phone-tap">tap screen → (${curStep + 1}/${sess.steps.length})</div>
        </div>`;
      phone.querySelector('.mcd-phone-screen').addEventListener('click', () => { stopPlay(); curStep = (curStep + 1) % sess.steps.length; drawSession(); });
    }

    function drawSession() {
      const sess = sessions[activeSess], steps = sess.steps;
      slider.max = steps.length - 1; slider.value = curStep;
      const cur = steps[curStep];
      scLbl.textContent = `event ${curStep + 1} / ${steps.length} (+${cur.t}s)`;
      renderPhone(sess, cur);

      const W = Math.max(260, stageW(laneWrap)), H = 196;
      laneSvg.innerHTML = ''; laneSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const ml = 62, mr = 14, mt = 26, mb = 26, pw = W - ml - mr;
      const yApp = mt + 44, ySrv = mt + 108;
      const xAt = i => ml + (steps.length > 1 ? (i / (steps.length - 1)) * pw : pw / 2);

      laneSvg.appendChild(el('text', { class: 'title', x: ml, y: 14 }, sess.title));
      if (W >= 420) laneSvg.appendChild(el('text', { class: 'mono small', x: ml + pw, y: 14, 'text-anchor': 'end' }, '33 kiosk visits · med 174s'));

      laneSvg.appendChild(el('line', { class: 'axis', x1: ml, y1: yApp, x2: ml + pw, y2: yApp }));
      laneSvg.appendChild(el('line', { class: 'axis', x1: ml, y1: ySrv, x2: ml + pw, y2: ySrv }));
      laneSvg.appendChild(el('text', { class: 'mono small strong', x: ml - 10, y: yApp + 3.5, 'text-anchor': 'end' }, 'iPhone'));
      laneSvg.appendChild(el('text', { class: 'mono small amber', x: ml - 10, y: ySrv + 3.5, 'text-anchor': 'end' }, 'Server'));

      for (let i = 1; i <= curStep; i++) {
        const a = steps[i - 1], b = steps[i];
        const x1 = xAt(i - 1), y1 = a.lane === 'server' ? ySrv : yApp;
        const x2 = xAt(i), y2 = b.lane === 'server' ? ySrv : yApp;
        if (a.lane !== b.lane) {
          const midX = (x1 + x2) / 2;
          laneSvg.appendChild(el('path', { d: `M${x1.toFixed(1)},${y1} C${midX.toFixed(1)},${y1} ${midX.toFixed(1)},${y2} ${x2.toFixed(1)},${y2}`, fill: 'none', stroke: 'var(--m-amber)', 'stroke-width': 1.6, 'stroke-dasharray': '3 2', opacity: 0.85 }));
          const dir = y2 > y1 ? 1 : -1;
          laneSvg.appendChild(el('polygon', { points: `${x2.toFixed(1)},${(y2 - dir * 5).toFixed(1)} ${(x2 - 3.2).toFixed(1)},${(y2 - dir * 10).toFixed(1)} ${(x2 + 3.2).toFixed(1)},${(y2 - dir * 10).toFixed(1)}`, fill: 'var(--m-amber)', opacity: 0.9 }));
        } else {
          laneSvg.appendChild(el('line', { x1: x1.toFixed(1), y1, x2: x2.toFixed(1), y2, stroke: a.lane === 'server' ? 'var(--m-amber)' : 'var(--m-blue)', 'stroke-width': 1.6, opacity: 0.35 }));
        }
      }

      const cx = xAt(curStep), cy = cur.lane === 'server' ? ySrv : yApp;
      laneSvg.appendChild(el('line', { class: 'cursor', x1: cx.toFixed(1), y1: mt + 8, x2: cx.toFixed(1), y2: H - mb }));
      laneSvg.appendChild(el('circle', { cx: cx.toFixed(1), cy, r: 10.5, fill: 'none', stroke: cur.tag === 'error' || cur.tag === 'bug' ? 'var(--m-red)' : 'var(--m-blue)', 'stroke-width': 1.2, opacity: 0.38 }));

      steps.forEach((st, i) => {
        const x = xAt(i), y = st.lane === 'server' ? ySrv : yApp;
        const isErr = st.tag === 'error' || st.tag === 'bug';
        const col = isErr ? 'var(--m-red)' : st.tag === 'pay' ? 'var(--m-teal)' : (st.lane === 'server' ? 'var(--m-amber)' : 'var(--m-blue)');
        laneSvg.appendChild(el('circle', { cx: x.toFixed(1), cy: y, r: i === curStep ? 6.2 : isErr ? 4.8 : clamp(pw / steps.length * .42, 1.6, 3.6), fill: i <= curStep ? col : 'var(--bg)', stroke: col, 'stroke-width': 1.7, opacity: i <= curStep ? 1 : 0.45 }));
        const hit = el('circle', { cx: x.toFixed(1), cy: y, r: 12, fill: 'transparent', style: 'cursor:pointer', display: pw / steps.length < 10 ? 'none' : null });
        hit.addEventListener('pointerenter', () => { if (!playing && !hoverHeld() && curStep !== i) { curStep = i; drawSession(); } });
        hit.addEventListener('click', () => { stopPlay(); curStep = i; drawSession(); });
        laneSvg.appendChild(hit);
      });

      if (pw / steps.length < 10) { // too many to hit one by one: the nearest event to the pointer
        const strip = el('rect', { class: 'hit', x: ml - 8, y: mt + 14, width: pw + 16, height: ySrv - mt + 10 });
        const at = e => { const b = laneSvg.getBoundingClientRect(); return clamp(Math.round(((e.clientX - b.left) * (W / (b.width || W)) - ml) / pw * (steps.length - 1)), 0, steps.length - 1); };
        strip.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !playing && !hoverHeld()) { const i = at(e); if (i !== curStep) { curStep = i; drawSession(); } } });
        strip.addEventListener('click', e => { stopPlay(); curStep = at(e); drawSession(); });
        laneSvg.appendChild(strip);
      }

      const call = SESSION_CALLOUTS[sess.id];
      const specIdx = call ? steps.findIndex(st => st.tag === call.tag) : -1;
      if (specIdx >= 0) {
        const lbl = el('text', { class: 'red halo small', y: yApp - 18, 'text-anchor': 'middle' }, call.lbl);
        laneSvg.appendChild(lbl);
        const half = lbl.getComputedTextLength() / 2;
        lbl.setAttribute('x', Math.min(Math.max(xAt(specIdx), ml + half), W - mr - half).toFixed(1));
      }
      laneSvg.appendChild(el('text', { class: 'mono small', x: ml, y: H - 7 }, `${steps[0].ts} (+0s)`));
      laneSvg.appendChild(el('text', { class: 'mono small', x: ml + pw, y: H - 7, 'text-anchor': 'end' }, `${steps[steps.length - 1].ts} (+${sess.duration_s}s)`));

      const detailTxt = cur.detail ? ` · <span class="${cur.tag === 'error' || cur.tag === 'bug' ? 'red' : 'ink'}">${escHtml(cur.detail)}</span>` : '';
      setReadout(shell.readout, `<strong>+${cur.t}s (${cur.ts} UTC)</strong> · ${escHtml(cur.ev)}${detailTxt}`, `<span class="ink">${cur.lane === 'server' ? 'mParticle Server' : 'iPhone v' + (sess.app_version || '26.x')}</span>`);
    }

    function stopPlay() { playing = false; clearInterval(timer); shell.btns.play.textContent = '▶ Play session'; shell.btns.play.setAttribute('aria-pressed', 'false'); }
    function selectSession(idx, autoPlay = false) {
      stopPlay(); activeSess = clamp(idx, 0, sessions.length - 1);
      pBtns.forEach((b, i) => b.setAttribute('aria-pressed', i === activeSess ? 'true' : 'false'));
      const st = sessions[activeSess].steps;
      const keyIdx = st.findIndex(x => x.tag === 'error' || x.tag === 'bug' || x.tag === 'warn');
      curStep = autoPlay ? 0 : (keyIdx >= 0 ? keyIdx : Math.min(3, st.length - 1));
      drawSession();
      if (autoPlay) startPlay();
    }
    function startPlay() {
      stopPlay(); playing = true;
      if (curStep >= sessions[activeSess].steps.length - 1) curStep = 0;
      shell.btns.play.textContent = '❚❚ Pause'; shell.btns.play.setAttribute('aria-pressed', 'true');
      timer = setInterval(() => {
        curStep += 1;
        if (curStep >= sessions[activeSess].steps.length) { curStep = sessions[activeSess].steps.length - 1; drawSession(); stopPlay(); return; }
        drawSession();
      }, reducedMotion ? 560 : 340);
    }

    slider.addEventListener('input', () => { stopPlay(); curStep = parseInt(slider.value, 10); drawSession(); });
    shell.btns.play.addEventListener('click', () => { if (playing) stopPlay(); else startPlay(); });
    bindKeys(shell, d => { stopPlay(); curStep = clamp(curStep + d, 0, sessions[activeSess].steps.length - 1); drawSession(); });
    observeWidth(shell.stage, drawSession);
    selectSession(0, false);

    return { announce: shell.announce, openSession(id) { const idx = sessions.findIndex(s => s.id === id); selectSession(idx >= 0 ? idx : 0, true); } };
  }

  /* ============================================================================
     FIGURE 7 (#mcd-mirror): McDonald's two guesses per category beside what I bought. Sorting is the point:
     by its score cake comes first, by what I bought it drops out of sight.
     ============================================================================ */
  const ML_NAME = {
    'Cakes': ['Cake', '蛋糕'], 'Potato Sides': ['Fries, hash browns', '薯条和薯饼'], 'Burgers / Sandwiches': ['Burgers', '汉堡'], 'Sharing and Bundles': ['Bundles', '套餐'], 'Ice Cream': ['Ice cream', '冰淇淋'],
    'Carbonated Beverages': ['Soda', '汽水'], 'Nuggets': ['Nuggets', '麦乐鸡'], 'Coffee': ['Coffee', '咖啡'], 'Other Breakfast': ['Other breakfast', '其他早餐'], 'Breakfast Multiple Product Bundles': ['Breakfast bundles', '早餐套餐'],
    'Dessert Pies': ['Pies', '派'], 'Breakfast Sandwiches': ['Breakfast sandwiches', '早餐汉堡'], 'Non-Food Products': ['Not food', '非食品'], 'Teas': ['Tea', '茶'], 'Non-Carbonated Beverages': ['Other drinks', '其他饮料'], 'Wraps': ['Wraps', '卷饼'], 'Other Sides': ['Other sides', '其他小食'],
  };
  function buildMirror(fig, data) {
    const shell = makeShell(fig, L('What McDonald’s expects me to buy, and what I bought', '麦当劳预测我会买什么，我实际买了什么'), [
      { cls: 'blue', label: L('next 30 days', '未来 30 天') },
      { cls: 'hollow', label: L('next 90 days', '未来 90 天') },
      { cls: 'red', label: L('30 days above 90: can’t be', '30 天高过 90 天：不可能') },
    ], [
      { key: 'score', label: L('Sort by its guess', '按它的预测排'), pressed: true },
      { key: 'real', label: L('Sort by what I bought', '按我实际买的排'), pressed: false },
    ]);
    const list = data.ml.products.map(p => ({ ...p, bad: p.p30 > p.p90 })), churn = { cat: 'churn', p30: data.ml.churn_30, p90: data.ml.churn_90, churn: true };
    let by = 'score', pick = null, odd = false, extra = false, y = new Map(), raf = 0;
    const svg = el('svg', { class: 'mcd-chart', role: 'img', 'aria-label': L('Seventeen categories, each with a 30-day and a 90-day chance and the orders I made in a year. Cake has the highest chance, 100%, and no orders', '十七个品类，每个都有 30 天和 90 天的概率，以及我一年里的订单数。蛋糕的概率最高，100%，订单是零') });
    shell.stage.appendChild(svg);
    const name = p => p.churn ? L('Leaving (churn)', '流失') : L(ML_NAME[p.cat][0], ML_NAME[p.cat][1]), pc = v => Math.round(v * 100) + '%';
    const order = () => { const a = [...list].sort(by === 'score' ? (p, q) => q.p30 - p.p30 : (p, q) => q.actual_365 - p.actual_365 || q.p90 - p.p90); if (extra) a.push(churn); return a; };
    function draw() {
      const W = stageW(shell.stage), small = W < 520, RH = small ? 30 : 26, rows = order(), top = 24, H = top + rows.length * RH + 24, left = small ? 142 : 168, right = small ? 62 : 190, pw = W - left - right, X = v => left + v * pw, maxN = 31;
      svg.innerHTML = ''; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      for (const v of small ? [0, .5, 1] : [0, .25, .5, .75, 1]) { svg.appendChild(el('line', { class: 'grid', x1: X(v), y1: top, x2: X(v), y2: H - 22 })); svg.appendChild(el('text', { class: 'small', x: X(v), y: H - 7, 'text-anchor': 'middle' }, pc(v))); }
      svg.appendChild(el('text', { class: 'small', x: left, y: 12 }, L(small ? 'its guess' : 'McDonald’s guess that I’ll buy it', small ? '它的预测' : '麦当劳预测我会买的概率')));
      svg.appendChild(el('text', { class: 'small', x: W - right + 20, y: 12 }, L(small ? 'bought' : 'orders in the last 365 days', small ? '实际' : '过去 365 天的订单数')));
      rows.forEach((p, i) => {
        const cy = y.has(p.cat) ? y.get(p.cat) : i, Y = top + (cy + .5) * RH, hot = pick === p.cat || (odd && p.bad), dim = (pick || odd) && !hot, g = el('g', { opacity: dim ? .35 : 1 });
        if (pick === p.cat) g.appendChild(el('rect', { x: 0, y: Y - RH / 2, width: W, height: RH, fill: 'var(--m-paper)' }));
        g.appendChild(el('text', { class: hot ? 'strong' : '', x: left - 12, y: Y + 4, 'text-anchor': 'end', style: 'font-size:13px' }, name(p)));
        const c = p.churn ? 'var(--m-amber)' : p.bad ? 'var(--m-red)' : 'var(--m-blue)';
        g.appendChild(el('line', { x1: X(p.p90), y1: Y, x2: X(p.p30), y2: Y, stroke: c, 'stroke-width': 2, opacity: .45 }));
        g.appendChild(el('circle', { cx: X(p.p90), cy: Y, r: 4.5, fill: 'var(--bg)', stroke: c, 'stroke-width': 1.6 }));
        g.appendChild(el('circle', { cx: X(p.p30), cy: Y, r: 5, fill: c }));
        if (!p.churn) {
          const n = p.actual_365, bw = n / maxN * (right - 50);
          if (!small && n) g.appendChild(el('rect', { x: W - right + 20, y: Y - 5, width: bw, height: 10, fill: 'var(--m-fill-strong)' }));
          g.appendChild(el('text', { class: 'ink' + (hot ? ' strong' : ''), x: W - right + 20 + (small || !n ? 0 : bw + 6), y: Y + 4, style: 'font-size:13px' }, String(n)));
        }
        const hit = el('rect', { class: 'hit', x: 0, y: Y - RH / 2, width: W, height: RH });
        hit.addEventListener('click', e => { odd = false; pick = pick === p.cat && e.pointerType === 'touch' ? null : p.cat; draw(); shell.announce(); });
        hit.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !raf && !hoverHeld() && pick !== p.cat) { pick = p.cat; odd = false; draw(); } });
        g.appendChild(hit); svg.appendChild(g);
      });
      const p = rows.find(r => r.cat === pick), cake = by === 'score' ? 1 : rows.findIndex(r => r.cat === 'Cakes') + 1;
      if (!p) {
        if (odd) setReadout(shell.readout, L('<strong>Five of 17</strong> are the wrong way round: more likely in 30 days than in 90.', '<strong>17 个里有 5 个</strong>反了：30 天内的概率比 90 天内还高。'), '');
        else setReadout(shell.readout, by === 'score' ? L('McDonald’s is surest about <strong>cake</strong>. I didn’t buy one all year.', '麦当劳最有把握的是<strong>蛋糕</strong>。我一年里一次也没买过。') : L(`By what I bought, cake falls from <strong>1st</strong> to <strong>${cake}th of 17</strong>.`, `按我实际买的排，蛋糕从<strong>第 1</strong> 掉到<strong>第 ${cake}</strong>，一共 17 个。`), '');
      } else if (p.churn) setReadout(shell.readout, L('<strong>Leaving:</strong> 6% in the next 30 days, 3% in the next 90.', '<strong>流失：</strong>未来 30 天 6%，未来 90 天 3%。'), L('Backwards too, if it means leaving within that time', '如果指的是在这段时间内离开，那也反了'));
      else setReadout(shell.readout, L(`<strong>${name(p)}:</strong> ${pc(p.p30)} in 30 days, ${pc(p.p90)} in 90. I ordered ${p.actual_365 ? `it ${p.actual_365} ${p.actual_365 === 1 ? 'time' : 'times'}` : 'none'} in a year.`, `<strong>${name(p)}：</strong>30 天内 ${pc(p.p30)}，90 天内 ${pc(p.p90)}。我一年里${p.actual_365 ? `点了 ${p.actual_365} 次` : '一次也没点'}。`), p.bad ? `<span class="red">${L('Impossible', '不可能')}</span>` : '');
    }
    function sort(k) {
      by = k; pick = null; odd = false; for (const b of ['score', 'real']) shell.btns[b].setAttribute('aria-pressed', b === k ? 'true' : 'false');
      const goal = new Map(order().map((p, i) => [p.cat, i])), from = new Map(goal); for (const [c, v] of y) from.set(c, v); cancelAnimationFrame(raf); raf = 0;
      if (reducedMotion) { y = goal; draw(); return; }
      let t = 0, before = performance.now();
      const step = ts => { t = Math.min(1, t + clamp(ts - before, 0, 50) / 600); before = ts; const e = t * t * (3 - 2 * t); y = new Map([...goal].map(([c, v]) => [c, lerp(from.get(c), v, e)])); raf = t < 1 ? requestAnimationFrame(step) : 0; draw(); };
      raf = requestAnimationFrame(step);
    }
    const settle = () => { cancelAnimationFrame(raf); raf = 0; y = new Map(order().map((p, i) => [p.cat, i])); };
    shell.btns.score.addEventListener('click', () => sort('score')); shell.btns.real.addEventListener('click', () => sort('real'));
    svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && pick && !raf && !hoverHeld()) { pick = null; draw(); } });
    bindKeys(shell, d => { const a = order(), i = a.findIndex(p => p.cat === pick); odd = false; pick = a[i < 0 ? (d > 0 ? 0 : a.length - 1) : (i + d + a.length) % a.length].cat; draw(); });
    settle(); observeWidth(shell.stage, draw); draw();
    return {
      announce: shell.announce,
      showChurn() { extra = true; settle(); pick = 'churn'; odd = false; draw(); },
      showOdd() { pick = null; odd = true; draw(); },
      sortReal() { sort('real'); },
    };
  }

  /* ------------------------------------------------------------- Bootstrap & Wire All Inline Action Links */
  const BUILDERS = { journey: buildJourney, rhythm: buildRhythm, atlas: buildAtlas, menu: buildMenu, deals: buildDeals, kiosk: buildKiosk, mirror: buildMirror };

  function wireActions(ready) {
    document.querySelectorAll('a.act[data-do]').forEach(link => {
      link.addEventListener('click', async e => {
        const href = link.getAttribute('href') || '';
        const target = href.startsWith('#') ? document.querySelector(href) : null;
        if (target) { e.preventDefault(); target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' }); }
        const doKey = link.getAttribute('data-do'), apis = await ready; // a press before the figures are drawn is kept for them
        if (!apis) return;
        holdHover();
        switch (doKey) {
          case 'era-dormant': apis.journey && apis.journey.setEra('dormant'); break;
          case 'era-nyc': apis.journey && apis.journey.setEra('nyc'); break;
          case 'era-philly': apis.journey && apis.journey.setEra('philly'); break;
          case 'era-boston': apis.journey && apis.journey.setEra('boston'); break;
          case 'replay-17s': apis.journey && apis.journey.replay17(); break;
          case 'clock-wed': apis.rhythm && apis.rhythm.filterWeekday(2, 19); break;
          case 'clock-sun': apis.rhythm && apis.rhythm.filterWeekday(6, 12); break;
          case 'clock-sweep': apis.rhythm && apis.rhythm.startSweep(); break;
          case 'trip-maine': apis.atlas && apis.atlas.focusTrip('maine'); break;
          case 'trip-chicago': apis.atlas && apis.atlas.focusTrip('chicago'); break;
          case 'trip-lax': apis.atlas && apis.atlas.focusTrip('lax'); break;
          case 'ip-ghosts': apis.atlas && apis.atlas.focusGhosts(); break;
          case 'play-trip': apis.atlas && apis.atlas.startPlay(); break;
          case 'tray-nuggets': apis.menu && apis.menu.selectCat('Chicken McNuggets'); break;
          case 'tray-value': apis.menu && apis.menu.selectCat('McDoubles'); break;
          case 'tray-breakfast': apis.menu && apis.menu.selectCat('McMuffins'); break;
          case 'tray-hq': apis.menu && apis.menu.selectCat('McPops'); break;
          case 'tray-ops': apis.menu && apis.menu.selectCat('Restaurant Operations'); break;
          case 'bau-low': apis.deals && apis.deals.jumpMonth('2025-06'); break;
          case 'bau-hm': apis.deals && apis.deals.jumpMonth('2025-10'); break;
          case 'sweep-bau': apis.deals && apis.deals.startSweep(); break;
          case 'sess-googleplus': apis.kiosk && apis.kiosk.openSession('2026-11-10'); break;
          case 'sess-mobile': apis.kiosk && apis.kiosk.openSession('2026-04-08'); break;
          case 'sess-bailout': apis.kiosk && apis.kiosk.openSession('2026-08-30'); break;
          case 'sess-lax': apis.kiosk && apis.kiosk.openSession('2026-10-13'); break;
          case 'ml-churn': apis.mirror && apis.mirror.showChurn(); break;
          case 'ml-odd': apis.mirror && apis.mirror.showOdd(); break;
          case 'ml-real': apis.mirror && apis.mirror.sortReal(); break;
        }
        const api = apis[href.replace('#mcd-', '')];
        if (api) api.announce();
      });
    });
  }

  function init() {
    const figs = [...document.querySelectorAll('figure[data-mcd]')];
    if (!figs.length) return;
    const src = figs[0].getAttribute('data-src');
    if (!src) return;
    const load = url => fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    // The state outlines only sit behind the map, so without them it still draws.
    wireActions(Promise.all([load(src), load(src.replace('overview', 'states')).catch(() => null)])
      .then(([data, shapes]) => {
        const apis = {}; data.shapes = shapes;
        return window.inTurns(figs, fig => {
          const kind = fig.getAttribute('data-mcd');
          if (BUILDERS[kind]) apis[kind] = BUILDERS[kind](fig, data);
        }).then(() => apis);
      })
      .catch(err => {
        console.error('Failed to initialize McDonald’s visualizations:', err);
        figs.forEach(f => window.figureFailed(f));
        return null;
      }));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
