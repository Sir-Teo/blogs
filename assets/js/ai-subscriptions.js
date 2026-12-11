/* Six bespoke interactive visualizations for
   "What every AI subscription actually buys you".
   Zero third-party dependencies — pure vanilla SVG & DOM interactive modules. */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';

  const PROV_COLOR = {
    google: '#0155bf',
    anthropic: '#c05621',
    openai: '#0e9972',
  };

  const CAT_COLORS = {
    apiCredits: '#0f172a',
    storage: '#0155bf',
    youtube: '#dc2626',
    health: '#0d9488',
    home: '#d97706',
    colab: '#4f46e5',
    flow: '#7c3aed',
    otherMedia: '#a855f7',
    compute: '#0387e7',
  };

  function el(tag, attrs, text) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined) continue;
        if (k === 'class') node.className = v;
        else if (k === 'html') node.innerHTML = v;
        else node.setAttribute(k, String(v));
      }
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function svgEl(tag, attrs, text) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined) continue;
        node.setAttribute(k, String(v));
      }
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function fmtUSD(v, decimals) {
    const neg = v < 0;
    const abs = Math.abs(v);
    const d = decimals !== undefined ? decimals : (abs >= 100 || Math.abs(abs - Math.round(abs)) < 0.005 ? 0 : 2);
    const s = abs.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    return (neg ? '−$' : '$') + s;
  }

  function fmtUSDExact(v) {
    const neg = v < 0;
    const abs = Math.abs(v);
    const s = abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (neg ? '−$' : '$') + s;
  }

  function fmtSignedUSD(v) {
    const sign = v > 0 ? '+' : v < 0 ? '−' : '';
    const abs = Math.abs(v);
    const d = abs >= 100 ? 0 : 2;
    return sign + '$' + abs.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function fmtMult(val, price) {
    if (!price) return '—';
    const m = val / price;
    return (m >= 10 ? m.toFixed(1) : m.toFixed(2)) + '×';
  }

  function planPrice(p, useAnnual) {
    return useAnnual && p.annualMonthly ? p.annualMonthly : p.price;
  }

  function planValue(p, layer) {
    if (layer === 'hard') return p.totals.hard;
    if (layer === 'max') return p.totals.max;
    return p.totals.real;
  }

  function makeTooltip(parent) {
    const tip = el('div', { class: 'ais-tip' });
    parent.appendChild(tip);
    return {
      show(html, evt) {
        tip.innerHTML = html;
        tip.classList.add('show');
        const rect = parent.getBoundingClientRect();
        const x = evt.clientX - rect.left;
        const y = evt.clientY - rect.top;
        const tw = tip.offsetWidth || 200;
        const th = tip.offsetHeight || 60;
        const left = Math.min(Math.max(8, x + 14), Math.max(8, rect.width - tw - 10));
        const top = y - th - 12 > 6 ? y - th - 12 : Math.min(rect.height - th - 8, y + 14);
        tip.style.left = left + 'px';
        tip.style.top = top + 'px';
      },
      hide() {
        tip.classList.remove('show');
      },
    };
  }

  const registry = {};

  /* =========================================================================
     FIGURE 1: THE VALUE ICEBERG (Stacked Bars + Log–Log Value Frontier)
     ========================================================================= */
  function mountLandscape(fig, data) {
    const body = fig.querySelector('.ais-body');
    const state = {
      layer: 'real',       // 'hard' | 'real' | 'max'
      view: 'bars',        // 'bars' | 'scatter'
      bracket: 'all',      // 'all' | 'budget' | '20' | '100' | '200' | '500'
      annual: false,
      selectedId: 'google-ai-pro',
    };

    const head = el('div', { class: 'ais-head' });
    const legend = el('div', { class: 'ais-legend' });
    legend.innerHTML = [
      '<span class="g"><i class="dot"></i>Google AI</span>',
      '<span class="c"><i class="dot"></i>Claude</span>',
      '<span class="o"><i class="dot"></i>OpenAI</span>',
      '<span class="hard"><i></i>Hard Floor</span>',
      '<span class="media"><i></i>Media / Flow</span>',
      '<span class="comp"><i></i>LLM &amp; Code</span>',
    ].join('');
    head.appendChild(legend);

    const actions = el('div', { class: 'ais-actions' });
    const layerBtns = [
      ['hard', 'Hard Floor'],
      ['real', 'Realistic'],
      ['max', 'Max Cap'],
    ].map(([id, label]) => {
      const b = el('button', { type: 'button', 'aria-pressed': state.layer === id ? 'true' : 'false' }, label);
      b.addEventListener('click', () => { state.layer = id; render(); });
      actions.appendChild(b);
      return [id, b];
    });

    const viewBtn = el('button', { type: 'button', class: 'accent', 'aria-pressed': 'false' }, 'Value Frontier');
    viewBtn.addEventListener('click', () => {
      state.view = state.view === 'bars' ? 'scatter' : 'bars';
      render();
    });
    actions.appendChild(viewBtn);

    const annualBtn = el('button', { type: 'button', 'aria-pressed': 'false' }, 'Annual Pricing');
    annualBtn.addEventListener('click', () => {
      state.annual = !state.annual;
      render();
    });
    actions.appendChild(annualBtn);
    head.appendChild(actions);

    const subpills = el('div', { class: 'ais-subpills' });
    subpills.appendChild(el('span', { class: 'ais-sublbl' }, 'Tier'));
    const bracketBtns = [
      ['all', 'All 12'],
      ['budget', 'Budget ($5–$8)'],
      ['20', '$20'],
      ['100', '$100'],
      ['200', '$200'],
      ['500', '$500'],
    ].map(([id, label]) => {
      const b = el('button', { type: 'button', 'aria-pressed': state.bracket === id ? 'true' : 'false' }, label);
      b.addEventListener('click', () => { state.bracket = id; render(); });
      subpills.appendChild(b);
      return [id, b];
    });

    const stage = el('div', { class: 'ais-stage' });
    const tip = makeTooltip(stage);
    const kpis = el('div', { class: 'ais-kpis' });
    const inspector = el('div', { class: 'ais-inspector' });

    body.innerHTML = '';
    body.append(head, subpills, stage, kpis, inspector);

    function filteredPlans() {
      if (state.bracket === 'all') return data.plans.slice();
      return data.plans.filter(p => p.bracket === state.bracket);
    }

    function renderBars(plans) {
      const W = 780;
      const rowH = 34;
      const padL = 200;
      const padR = 132;
      const padT = 26;
      const padB = 26;
      const H = padT + plans.length * rowH + padB;
      const plotW = W - padL - padR;

      const sorted = plans.slice().sort((a, b) => planValue(b, state.layer) - planValue(a, state.layer));
      const maxVal = Math.max(
        state.layer === 'hard' ? 550 : state.layer === 'max' ? 12800 : 4200,
        ...sorted.map(p => Math.max(planValue(p, state.layer), planPrice(p, state.annual)))
      );

      const svg = svgEl('svg', { class: 'ais-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Subscription value comparison bars' });

      // Grid lines
      const ticks = 4;
      for (let i = 0; i <= ticks; i++) {
        const v = (maxVal / ticks) * i;
        const x = padL + (v / maxVal) * plotW;
        svg.appendChild(svgEl('line', {
          x1: x, y1: padT - 6, x2: x, y2: H - padB + 4,
          stroke: 'var(--line)', 'stroke-width': 1, 'stroke-dasharray': i === 0 ? null : '2 3',
        }));
        svg.appendChild(svgEl('text', {
          x, y: padT - 11, 'text-anchor': i === 0 ? 'start' : 'middle',
          fill: 'var(--fg-3)', 'font-size': 10.5, class: 'mono',
        }, fmtUSD(v, 0)));
      }

      sorted.forEach((p, idx) => {
        const y = padT + idx * rowH;
        const price = planPrice(p, state.annual);
        const total = planValue(p, state.layer);
        const isSel = p.id === state.selectedId;
        const g = svgEl('g', { style: 'cursor:pointer' });

        if (isSel) {
          g.appendChild(svgEl('rect', {
            x: 2, y: y - 1, width: W - 4, height: rowH - 2, rx: 5,
            fill: 'var(--accent-soft)',
          }));
        }

        // Provider color dot + label
        g.appendChild(svgEl('circle', {
          cx: 12, cy: y + rowH / 2 - 1, r: 4,
          fill: PROV_COLOR[p.provider],
        }));
        g.appendChild(svgEl('text', {
          x: 23, y: y + rowH / 2 + 3, fill: 'var(--fg)',
          'font-size': 12, 'font-weight': isSel ? 600 : 500,
        }, p.name));

        // Price tag right-aligned in label gutter
        g.appendChild(svgEl('text', {
          x: padL - 10, y: y + rowH / 2 + 3, 'text-anchor': 'end',
          fill: 'var(--fg-3)', 'font-size': 10.5, class: 'mono',
        }, fmtUSD(price)));

        // Stacked segments
        const barY = y + 6;
        const barH = rowH - 14;
        const hardW = (p.totals.hard / maxVal) * plotW;
        const mediaVal = state.layer === 'hard' ? 0 : state.layer === 'max' ? p.media.max : p.media.real;
        const compVal = state.layer === 'hard' ? 0 : state.layer === 'max' ? p.compute.max : p.compute.real;
        const mediaW = (mediaVal / maxVal) * plotW;
        const compW = (compVal / maxVal) * plotW;

        // Track
        g.appendChild(svgEl('rect', {
          x: padL, y: barY, width: plotW, height: barH, rx: 3,
          fill: 'var(--subtle)',
        }));

        let cx = padL;
        if (hardW > 0.5) {
          g.appendChild(svgEl('rect', {
            x: cx, y: barY, width: Math.max(2, hardW), height: barH, rx: 2,
            fill: 'var(--fg)', opacity: 0.88,
          }));
          cx += hardW;
        }
        if (mediaW > 0.5) {
          g.appendChild(svgEl('rect', {
            x: cx, y: barY, width: Math.max(2, mediaW), height: barH,
            fill: '#7c3aed', opacity: 0.78,
          }));
          cx += mediaW;
        }
        if (compW > 0.5) {
          g.appendChild(svgEl('rect', {
            x: cx, y: barY, width: Math.max(2, compW), height: barH, rx: 2,
            fill: PROV_COLOR[p.provider], opacity: 0.86,
          }));
          cx += compW;
        }

        // Price tick marker line on bar
        const px = padL + Math.min(plotW, (price / maxVal) * plotW);
        g.appendChild(svgEl('line', {
          x1: px, y1: barY - 3, x2: px, y2: barY + barH + 3,
          stroke: '#ad2111', 'stroke-width': 1.8,
        }));

        // Right-side total + multiplier
        const labelX = padL + plotW + 10;
        g.appendChild(svgEl('text', {
          x: labelX, y: y + rowH / 2 + 3, fill: 'var(--fg)',
          'font-size': 11.5, 'font-weight': 600, class: 'mono',
        }, fmtUSD(total)));
        g.appendChild(svgEl('text', {
          x: W - 8, y: y + rowH / 2 + 3, 'text-anchor': 'end',
          fill: total >= price ? 'var(--good)' : 'var(--fg-3)',
          'font-size': 11, 'font-weight': 600, class: 'mono',
        }, fmtMult(total, price)));

        g.addEventListener('click', () => {
          state.selectedId = p.id;
          render();
        });
        g.addEventListener('mousemove', evt => {
          tip.show(
            `<strong>${p.name} (${fmtUSDExact(price)}/mo)</strong>` +
            `<div class="mono">Hard Floor: ${fmtUSDExact(p.totals.hard)}</div>` +
            `<div class="mono">Media/Flow: ${fmtUSD(mediaVal)} · Compute: ${fmtUSD(compVal)}</div>` +
            `<div class="mono">Total: ${fmtUSDExact(total)} (${fmtMult(total, price)})</div>`,
            evt
          );
        });
        g.addEventListener('mouseleave', () => tip.hide());
        svg.appendChild(g);
      });

      // Price tick legend note
      svg.appendChild(svgEl('line', {
        x1: padL, y1: H - 10, x2: padL + 10, y2: H - 10,
        stroke: '#ad2111', 'stroke-width': 2,
      }));
      svg.appendChild(svgEl('text', {
        x: padL + 15, y: H - 6, fill: 'var(--fg-3)', 'font-size': 10.5,
      }, 'Red vertical tick marks subscription price; click any plan to inspect its full receipt below.'));

      return svg;
    }

    function renderScatter(plans) {
      const W = 780;
      const H = 370;
      const padL = 66;
      const padR = 30;
      const padT = 26;
      const padB = 46;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      const xMin = Math.log10(3.5);
      const xMax = Math.log10(700);
      const yMinVal = state.layer === 'hard' ? 2 : 10;
      const yMaxVal = state.layer === 'hard' ? 900 : state.layer === 'max' ? 20000 : 7000;
      const yMin = Math.log10(yMinVal);
      const yMax = Math.log10(yMaxVal);

      const sx = v => padL + ((Math.log10(Math.max(3.5, v)) - xMin) / (xMax - xMin)) * plotW;
      const sy = v => padT + plotH - ((Math.log10(Math.max(yMinVal, v)) - yMin) / (yMax - yMin)) * plotH;

      const svg = svgEl('svg', { class: 'ais-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Log-log price versus absolute value scatter' });

      // Clip rect for diagonal iso-multiplier rays
      const defs = svgEl('defs');
      const clip = svgEl('clipPath', { id: 'ais-scat-clip' });
      clip.appendChild(svgEl('rect', { x: padL, y: padT, width: plotW, height: plotH }));
      defs.appendChild(clip);
      svg.appendChild(defs);

      // Axes grids
      [5, 10, 20, 50, 100, 200, 500].forEach(xv => {
        const x = sx(xv);
        svg.appendChild(svgEl('line', { x1: x, y1: padT, x2: x, y2: padT + plotH, stroke: 'var(--line)', 'stroke-width': 1 }));
        svg.appendChild(svgEl('text', { x, y: padT + plotH + 16, 'text-anchor': 'middle', fill: 'var(--fg-3)', 'font-size': 10.5, class: 'mono' }, '$' + xv));
      });
      const yTicks = state.layer === 'hard' ? [5, 20, 100, 500] : [20, 100, 500, 2000, 10000];
      yTicks.filter(v => v >= yMinVal && v <= yMaxVal).forEach(yv => {
        const y = sy(yv);
        svg.appendChild(svgEl('line', { x1: padL, y1: y, x2: padL + plotW, y2: y, stroke: 'var(--line)', 'stroke-width': 1 }));
        svg.appendChild(svgEl('text', { x: padL - 8, y: y + 3.5, 'text-anchor': 'end', fill: 'var(--fg-3)', 'font-size': 10.5, class: 'mono' }, fmtUSD(yv, 0)));
      });

      // Iso-multiplier rays
      const rayG = svgEl('g', { 'clip-path': 'url(#ais-scat-clip)' });
      const rays = state.layer === 'hard' ? [1, 2, 5] : [1, 5, 10, 20, 50];
      rays.forEach(m => {
        const x1 = 3.5, y1 = 3.5 * m;
        const x2 = 700, y2 = 700 * m;
        rayG.appendChild(svgEl('line', {
          x1: sx(x1), y1: sy(y1), x2: sx(x2), y2: sy(y2),
          stroke: m === 1 ? '#ad2111' : 'var(--line-2)',
          'stroke-width': m === 1 ? 1.4 : 1,
          'stroke-dasharray': m === 1 ? '4 3' : '2 4',
        }));
        // Place ray label neatly in clear plot space
        const lxPrice = m === 1 ? 280 : m === 20 ? 48 : m >= 50 ? 60 : 280;
        const lyVal = lxPrice * m;
        if (lyVal >= yMinVal * 1.15 && lyVal <= yMaxVal * 0.85) {
          rayG.appendChild(svgEl('text', {
            x: sx(lxPrice), y: sy(lyVal) - 5,
            fill: m === 1 ? '#ad2111' : 'var(--fg-3)',
            'font-size': 10, class: 'mono',
          }, m === 1 ? '1× break-even' : m + '×'));
        }
      });
      svg.appendChild(rayG);

      // Axis labels
      svg.appendChild(svgEl('text', { x: padL + plotW / 2, y: H - 8, 'text-anchor': 'middle', fill: 'var(--fg-2)', 'font-size': 11.5 }, 'Monthly subscription price (log scale)'));
      svg.appendChild(svgEl('text', {
        x: 16, y: padT + plotH / 2, 'text-anchor': 'middle', fill: 'var(--fg-2)', 'font-size': 11.5,
        transform: `rotate(-90 16 ${padT + plotH / 2})`,
      }, state.layer === 'hard' ? 'Hard Retail Floor ($/mo, log)' : state.layer === 'max' ? 'Max Theoretical Cap ($/mo, log)' : 'Realistic Power-User Value ($/mo, log)'));

      // Smart label offsets so clustered $20/$100/$200 points never collide
      const labelOffsets = {
        'google-ai-plus': [9, -6],
        'chatgpt-go': [9, 13],
        'google-ai-pro': [10, -8],
        'claude-pro': [10, 4],
        'chatgpt-plus': [10, 14],
        'google-ai-ultra-5x': [-8, -10],
        'claude-max': [10, -2],
        'chatgpt-pro-100': [10, 12],
        'google-ai-ultra-20x': [-8, -10],
        'claude-ultra': [10, -2],
        'chatgpt-pro-200': [10, 13],
        'chatgpt-pro-500': [-10, -10],
      };

      plans.forEach(p => {
        const price = planPrice(p, state.annual);
        const val = planValue(p, state.layer);
        const isZeroHard = state.layer === 'hard' && val <= 0;
        const cx = sx(price);
        const cy = isZeroHard ? padT + plotH - 8 : sy(val);
        const isSel = p.id === state.selectedId;
        const g = svgEl('g', { style: 'cursor:pointer' });

        if (isSel) {
          g.appendChild(svgEl('circle', {
            cx, cy, r: 12, fill: PROV_COLOR[p.provider], opacity: 0.18,
          }));
        }
        g.appendChild(svgEl('circle', {
          cx, cy, r: isSel ? 7 : 5.5,
          fill: isZeroHard ? 'var(--bg)' : PROV_COLOR[p.provider],
          stroke: PROV_COLOR[p.provider],
          'stroke-width': isZeroHard ? 2 : 1.5,
        }));

        const [dx, dy] = labelOffsets[p.id] || [9, 3];
        const anchor = dx < 0 ? 'end' : 'start';
        const lblText = isZeroHard ? `${p.shortName} ($0)` : p.shortName;
        g.appendChild(svgEl('text', {
          x: cx + dx, y: cy + dy, 'text-anchor': anchor,
          fill: isSel ? 'var(--fg)' : 'var(--fg-2)',
          'font-size': 10.8, 'font-weight': isSel ? 600 : 500,
        }, lblText));

        g.addEventListener('click', () => { state.selectedId = p.id; render(); });
        g.addEventListener('mousemove', evt => {
          tip.show(
            `<strong>${p.name}</strong>` +
            `<div class="mono">Price: ${fmtUSDExact(price)}/mo</div>` +
            `<div class="mono">Value: ${fmtUSDExact(val)}/mo (${fmtMult(val, price)})</div>`,
            evt
          );
        });
        g.addEventListener('mouseleave', () => tip.hide());
        svg.appendChild(g);
      });

      return svg;
    }

    function renderInspector() {
      const p = data.plans.find(x => x.id === state.selectedId) || data.plans[0];
      const price = planPrice(p, state.annual);
      const prov = data.providers[p.provider];

      inspector.innerHTML = '';
      const left = el('div');
      const title = el('div', { class: 'ais-insp-title' });
      title.append(
        el('strong', null, p.name),
        el('span', { class: `ais-pill-tag ${p.provider}` }, prov.short),
        el('span', { class: 'ais-card-price' }, `${fmtUSDExact(price)}/mo${state.annual && p.annualMonthly ? ' (annual)' : ''}`)
      );
      const nums = el('div', { class: 'ais-insp-nums' });
      nums.innerHTML = [
        `<span>Hard Floor <b>${fmtUSDExact(p.totals.hard)}</b> (${fmtMult(p.totals.hard, price)})</span>`,
        `<span>Realistic <b>${fmtUSD(p.totals.real)}</b> (${fmtMult(p.totals.real, price)})</span>`,
        `<span>Max Cap <b>${fmtUSD(p.totals.max)}</b> (${fmtMult(p.totals.max, price)})</span>`,
      ].join('');
      const meta = el('div', { class: 'ais-card-meta', style: 'margin-top:0.35rem' },
        `Model: ${p.primaryModel} · Context: ${p.contextWindow} · Coding: ${p.codingTool} · 5h Wall: ${p.has5hCap ? 'Yes' : 'None'}`);
      left.append(title, nums, meta);

      const list = el('ul', { class: 'ais-insp-list' });
      p.perks.slice(0, 3).forEach(t => list.appendChild(el('li', null, t)));
      p.caveats.slice(0, 2).forEach(t => list.appendChild(el('li', { class: 'caveat' }, t)));
      inspector.append(left, list);
    }

    function renderKPIs(plans) {
      const byVal = plans.slice().sort((a, b) => planValue(b, state.layer) - planValue(a, state.layer));
      const byMult = plans.slice().sort((a, b) => (planValue(b, state.layer) / planPrice(b, state.annual)) - (planValue(a, state.layer) / planPrice(a, state.annual)));
      const topVal = byVal[0];
      const topMult = byMult[0];
      const topSurplus = plans.slice().sort((a, b) => (planValue(b, state.layer) - planPrice(b, state.annual)) - (planValue(a, state.layer) - planPrice(a, state.annual)))[0];
      const zeroFloorCount = plans.filter(p => p.totals.hard === 0).length;

      kpis.innerHTML = '';
      [
        ['Highest Absolute Value', fmtUSD(planValue(topVal, state.layer)), `${topVal.name} (${fmtUSD(planPrice(topVal, state.annual))}/mo)`],
        ['Best Multiplier', fmtMult(planValue(topMult, state.layer), planPrice(topMult, state.annual)), `${topMult.name}`],
        ['Largest Net Surplus', fmtSignedUSD(planValue(topSurplus, state.layer) - planPrice(topSurplus, state.annual)), `${topSurplus.name} per month`],
        ['Zero-Floor Plans', `${zeroFloorCount} of ${plans.length}`, 'Pure compute, $0 hard retail bundle'],
      ].forEach(([l, v, s]) => {
        const c = el('div', { class: 'ais-kpi' });
        c.append(el('div', { class: 'ais-kpi-lbl' }, l), el('div', { class: 'ais-kpi-val' }, v), el('div', { class: 'ais-kpi-sub' }, s));
        kpis.appendChild(c);
      });
    }

    function render() {
      layerBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', state.layer === id ? 'true' : 'false'));
      bracketBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', state.bracket === id ? 'true' : 'false'));
      viewBtn.setAttribute('aria-pressed', state.view === 'scatter' ? 'true' : 'false');
      annualBtn.setAttribute('aria-pressed', state.annual ? 'true' : 'false');

      const plans = filteredPlans();
      if (!plans.some(p => p.id === state.selectedId)) state.selectedId = plans[0].id;

      stage.querySelectorAll('svg').forEach(n => n.remove());
      stage.appendChild(state.view === 'scatter' ? renderScatter(plans) : renderBars(plans));
      renderKPIs(plans);
      renderInspector();
    }

    render();
    fig.classList.add('ready');

    registry['ai-landscape'] = {
      act(cmd) {
        if (cmd === 'layer-hard') { state.layer = 'hard'; state.view = 'bars'; state.bracket = 'all'; }
        else if (cmd === 'layer-real') { state.layer = 'real'; state.view = 'bars'; state.bracket = 'all'; }
        else if (cmd === 'layer-max') { state.layer = 'max'; state.view = 'bars'; state.bracket = 'all'; }
        else if (cmd === 'view-scatter') { state.view = 'scatter'; state.bracket = 'all'; }
        else if (cmd === 'toggle-annual') { state.annual = true; state.bracket = '20'; state.selectedId = 'google-ai-pro'; state.layer = 'hard'; }
        else if (cmd.startsWith('plan-')) { state.selectedId = cmd.slice(5); state.bracket = 'all'; }
        else if (cmd.startsWith('bracket-')) { state.bracket = cmd.slice(8); state.view = 'bars'; }
        render();
      },
    };
  }

  /* =========================================================================
     FIGURE 2: INSIDE THE BUNDLE (Dollar-for-Dollar Anatomy Duel)
     ========================================================================= */
  function mountAnatomy(fig, data) {
    const body = fig.querySelector('.ais-body');
    const state = {
      bracket: '20',        // 'budget' | '20' | '100' | '200' | 'top'
      layer: 'hard',        // 'hard' | 'real' | 'max'
      legacyStorage: false,
      ultraVeoDisc: false,
    };

    const head = el('div', { class: 'ais-head' });
    const tabs = el('div', { class: 'ais-actions', style: 'margin-left:0' });
    const bracketBtns = [
      ['budget', 'Budget ($5–$8)'],
      ['20', '$20 Tier'],
      ['100', '$100 Tier'],
      ['200', '$200 Tier'],
      ['top', '$200 vs $500'],
    ].map(([id, label]) => {
      const b = el('button', { type: 'button', 'aria-pressed': state.bracket === id ? 'true' : 'false' }, label);
      b.addEventListener('click', () => { state.bracket = id; render(); });
      tabs.appendChild(b);
      return [id, b];
    });
    head.appendChild(tabs);

    const rightActs = el('div', { class: 'ais-actions' });
    const layerBtns = [
      ['hard', 'Hard Floor Only'],
      ['real', 'All Value (Realistic)'],
      ['max', 'All Value (Max Cap)'],
    ].map(([id, label]) => {
      const b = el('button', { type: 'button', class: 'accent', 'aria-pressed': state.layer === id ? 'true' : 'false' }, label);
      b.addEventListener('click', () => { state.layer = id; render(); });
      rightActs.appendChild(b);
      return [id, b];
    });
    head.appendChild(rightActs);

    const subpills = el('div', { class: 'ais-subpills' });
    subpills.appendChild(el('span', { class: 'ais-sublbl' }, 'Sensitivity'));
    const legacyBtn = el('button', { type: 'button', 'aria-pressed': 'false' }, 'Legacy Google Storage ($10/TB)');
    legacyBtn.addEventListener('click', () => { state.legacyStorage = !state.legacyStorage; render(); });
    const veoBtn = el('button', { type: 'button', 'aria-pressed': 'false' }, 'Ultra 5-cr Veo Discount ($0.08/cr)');
    veoBtn.addEventListener('click', () => { state.ultraVeoDisc = !state.ultraVeoDisc; render(); });
    subpills.append(legacyBtn, veoBtn);

    const grid = el('div', { class: 'ais-duel-grid' });
    body.innerHTML = '';
    body.append(head, subpills, grid);

    function getPlans() {
      if (state.bracket === 'top') {
        return ['google-ai-ultra-20x', 'claude-ultra', 'chatgpt-pro-500'].map(id => data.plans.find(p => p.id === id));
      }
      return data.plans.filter(p => p.bracket === state.bracket);
    }

    function decompose(p) {
      const storage = state.legacyStorage ? p.hard.storageLegacy : p.hard.storage;
      const items = [
        { key: 'apiCredits', label: `API Credits${p.apiCreditsRollover !== 'None' ? ` (${p.apiCreditsRollover === '12-mo rollover' ? '12m' : '1m'})` : ''}`, val: p.hard.apiCredits, color: CAT_COLORS.apiCredits },
        { key: 'storage', label: p.hard.storageTB > 0 ? `Storage (${p.hard.storageTB < 1 ? '400 GB' : p.hard.storageTB + ' TB'})` : 'Cloud Storage', val: storage, color: CAT_COLORS.storage },
        { key: 'youtube', label: p.hard.youtube > 0 ? p.hard.youtubeLabel : 'YouTube Premium', val: p.hard.youtube, color: CAT_COLORS.youtube },
        { key: 'health', label: 'Google Health', val: p.hard.health, color: CAT_COLORS.health },
        { key: 'home', label: p.hard.home > 0 ? p.hard.homeLabel : 'Home / Nest', val: p.hard.home, color: CAT_COLORS.home },
        { key: 'colab', label: p.hard.colabUnits > 0 ? `Colab (${p.hard.colabUnits.toLocaleString()} u)` : 'Colab GPUs', val: p.hard.colab, color: CAT_COLORS.colab },
      ];
      if (state.layer !== 'hard') {
        const flowVal = state.layer === 'max' || state.ultraVeoDisc ? p.media.flowMax : p.media.flowReal;
        const otherMedia = state.layer === 'max' ? p.media.otherMax : p.media.otherReal;
        const comp = state.layer === 'max' ? p.compute.max : p.compute.real;
        items.push(
          { key: 'flow', label: p.media.flowCredits > 0 ? `Flow Video (${(p.media.flowCredits / 1000 >= 1 ? (p.media.flowCredits / 1000) + 'k' : p.media.flowCredits)} cr)` : 'Video Generation', val: flowVal, color: CAT_COLORS.flow },
          { key: 'otherMedia', label: 'Image / Voice / Music', val: otherMedia, color: CAT_COLORS.otherMedia },
          { key: 'compute', label: 'LLM & Coding Compute', val: comp, color: PROV_COLOR[p.provider] }
        );
      }
      const total = items.reduce((s, it) => s + it.val, 0);
      return { items, total };
    }

    function render() {
      bracketBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', state.bracket === id ? 'true' : 'false'));
      layerBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', state.layer === id ? 'true' : 'false'));
      legacyBtn.setAttribute('aria-pressed', state.legacyStorage ? 'true' : 'false');
      veoBtn.setAttribute('aria-pressed', state.ultraVeoDisc ? 'true' : 'false');
      veoBtn.hidden = state.layer === 'hard';

      const plans = getPlans();
      grid.className = 'ais-duel-grid' + (plans.length === 2 ? ' two-col' : '');
      const decoded = plans.map(p => ({ p, ...decompose(p) }));
      const maxTot = Math.max(10, ...decoded.map(d => Math.max(d.total, d.p.price)));
      const bestTot = Math.max(...decoded.map(d => d.total));

      grid.innerHTML = '';
      decoded.forEach(({ p, items, total }) => {
        const card = el('div', { class: 'ais-plan-card' + (total === bestTot && total > 0 ? ' winner' : '') });
        const top = el('div', { class: 'ais-card-top' });
        top.append(
          el('span', { class: 'ais-card-name' }, p.name),
          el('span', { class: 'ais-card-price' }, `${fmtUSDExact(p.price)}/mo`)
        );
        const meta = el('div', { class: 'ais-card-meta' },
          `${p.primaryModel} · ${fmtMult(total, p.price)} return (${fmtSignedUSD(total - p.price)} net)`);

        // Vertical proportional column SVG (shared scale across cards!)
        const W = 220, H = 176, padB = 22, padT = 16, colW = 74;
        const barMaxH = H - padT - padB;
        const svg = svgEl('svg', { class: 'ais-stack-viz', viewBox: `0 0 ${W} ${H}` });

        // Baseline
        svg.appendChild(svgEl('line', { x1: 12, y1: H - padB, x2: W - 12, y2: H - padB, stroke: 'var(--line-2)', 'stroke-width': 1 }));

        // Left narrow bar: Subscription Price
        const priceH = Math.max(2, (p.price / maxTot) * barMaxH);
        const priceX = 28;
        svg.appendChild(svgEl('rect', {
          x: priceX, y: H - padB - priceH, width: 32, height: priceH, rx: 3,
          fill: 'var(--subtle)', stroke: 'var(--line-2)', 'stroke-width': 1,
        }));
        svg.appendChild(svgEl('text', { x: priceX + 16, y: H - 7, 'text-anchor': 'middle', fill: 'var(--fg-3)', 'font-size': 10 }, 'Price'));
        svg.appendChild(svgEl('text', {
          x: priceX + 16, y: H - padB - priceH - 5, 'text-anchor': 'middle',
          fill: 'var(--fg-2)', 'font-size': 10, class: 'mono',
        }, fmtUSD(p.price)));

        // Right stacked bar: Total Value
        const valX = 96;
        let curY = H - padB;
        const segNodes = {};
        items.forEach(it => {
          if (it.val <= 0) return;
          const sh = Math.max(2, (it.val / maxTot) * barMaxH);
          curY -= sh;
          const rect = svgEl('rect', {
            x: valX, y: curY, width: colW, height: sh, rx: 1.5,
            fill: it.color, opacity: 0.88, stroke: 'var(--bg)', 'stroke-width': 0.8,
          });
          svg.appendChild(rect);
          segNodes[it.key] = rect;
        });

        // Break-even dashed horizontal line at plan price
        const py = H - padB - priceH;
        svg.appendChild(svgEl('line', {
          x1: priceX + 32, y1: py, x2: valX + colW + 8, y2: py,
          stroke: '#ad2111', 'stroke-width': 1, 'stroke-dasharray': '3 2',
        }));

        svg.appendChild(svgEl('text', { x: valX + colW / 2, y: H - 7, 'text-anchor': 'middle', fill: 'var(--fg-2)', 'font-size': 10, 'font-weight': 600 }, 'Value'));
        svg.appendChild(svgEl('text', {
          x: valX + colW / 2, y: Math.max(11, curY - 5), 'text-anchor': 'middle',
          fill: 'var(--fg)', 'font-size': 11, 'font-weight': 600, class: 'mono',
        }, fmtUSD(total)));

        // Itemized receipt rows linked to SVG segments
        const receipt = el('div', { class: 'ais-receipt' });
        items.forEach(it => {
          const row = el('div', { class: 'ais-r-row' + (it.val === 0 ? ' zero' : '') });
          const lbl = el('span', { class: 'lbl' });
          lbl.append(el('i', { class: 'sw', style: `background:${it.color}` }), document.createTextNode(it.label));
          row.append(lbl, el('span', { class: 'val' }, fmtUSDExact(it.val)));
          if (segNodes[it.key]) {
            row.addEventListener('mouseenter', () => {
              Object.entries(segNodes).forEach(([k, r]) => r.setAttribute('opacity', k === it.key ? '1' : '0.28'));
            });
            row.addEventListener('mouseleave', () => {
              Object.values(segNodes).forEach(r => r.setAttribute('opacity', '0.88'));
            });
          }
          receipt.appendChild(row);
        });
        const totRow = el('div', { class: 'ais-r-row total' });
        totRow.append(el('span', { class: 'lbl' }, 'Total Value'), el('span', { class: 'val' }, fmtUSDExact(total)));
        receipt.appendChild(totRow);

        card.append(top, meta, svg, receipt);
        grid.appendChild(card);
      });
    }

    render();
    fig.classList.add('ready');

    registry['ai-anatomy'] = {
      act(cmd) {
        if (cmd === 'budget-hard') { state.bracket = 'budget'; state.layer = 'real'; }
        else if (cmd === '20-hard') { state.bracket = '20'; state.layer = 'hard'; }
        else if (cmd === '20-real') { state.bracket = '20'; state.layer = 'real'; }
        else if (cmd === '100-hard') { state.bracket = '100'; state.layer = 'hard'; }
        else if (cmd === '200-real') { state.bracket = '200'; state.layer = 'real'; }
        else if (cmd === 'legacy-storage') { state.bracket = '200'; state.layer = 'hard'; state.legacyStorage = true; }
        else if (cmd === 'veo-discount') { state.bracket = '200'; state.layer = 'real'; state.ultraVeoDisc = true; }
        render();
      },
    };
  }

  /* =========================================================================
     FIGURE 3: THE COMPUTE SUBSIDY ENGINE (Telemetry + Caching Reality Slider)
     ========================================================================= */
  function mountCompute(fig, data) {
    const body = fig.querySelector('.ais-body');
    const state = {
      cacheHit: 0.70,      // 0% to 85% prompt cache hit rate
      util: 0.35,          // 15% to 100% weekly quota utilization
      googleCarbon: false, // toggle Neon/Hydrogen ($121/wk) vs Carbon-weighted ($40/wk) on Pro
      rightTab: 'sim',     // 'sim' | 'rates'
    };

    const head = el('div', { class: 'ais-head' });
    const legend = el('div', { class: 'ais-legend' });
    legend.innerHTML = [
      '<span class="g"><i class="dot"></i>Google</span>',
      '<span class="c"><i class="dot"></i>Claude</span>',
      '<span class="o"><i class="dot"></i>OpenAI</span>',
      '<span><i></i>Faded bar = uncached max cap</span>',
    ].join('');
    const acts = el('div', { class: 'ais-actions' });
    const carbonBtn = el('button', { type: 'button', 'aria-pressed': 'false' }, 'Google Pro: Carbon Pool ($40/wk)');
    carbonBtn.addEventListener('click', () => { state.googleCarbon = !state.googleCarbon; render(); });
    const tabSim = el('button', { type: 'button', class: 'accent', 'aria-pressed': 'true' }, 'Cache Simulator');
    const tabRates = el('button', { type: 'button', class: 'accent', 'aria-pressed': 'false' }, 'API Rate Card');
    tabSim.addEventListener('click', () => { state.rightTab = 'sim'; render(); });
    tabRates.addEventListener('click', () => { state.rightTab = 'rates'; render(); });
    acts.append(carbonBtn, tabSim, tabRates);
    head.append(legend, acts);

    const split = el('div', { class: 'ais-split' });
    const leftPanel = el('div', { class: 'ais-panel' });
    const rightPanel = el('div', { class: 'ais-panel' });
    split.append(leftPanel, rightPanel);

    // Persistent right-panel DOM so sliders drag smoothly at 60fps
    const simBox = el('div');
    simBox.appendChild(el('div', { class: 'ais-panel-title' }, 'Why 61× ceilings shrink in practice'));
    const sliders = el('div', { class: 'ais-slider-group' });

    const r1 = el('div', { class: 'ais-slider-row' });
    const t1 = el('div', { class: 'ais-slider-top' });
    const o1 = el('output');
    t1.append(el('span', null, 'Weekly quota utilization'), o1);
    const i1 = el('input', { type: 'range', min: 15, max: 100, step: 5, value: Math.round(state.util * 100) });
    i1.addEventListener('input', () => { state.util = Number(i1.value) / 100; render(); });
    r1.append(t1, i1);

    const r2 = el('div', { class: 'ais-slider-row' });
    const t2 = el('div', { class: 'ais-slider-top' });
    const o2 = el('output');
    t2.append(el('span', null, 'Prompt cache hit rate'), o2);
    const i2 = el('input', { type: 'range', min: 0, max: 85, step: 5, value: Math.round(state.cacheHit * 100) });
    i2.addEventListener('input', () => { state.cacheHit = Number(i2.value) / 100; render(); });
    r2.append(t2, i2);

    sliders.append(r1, r2);
    simBox.appendChild(sliders);

    const pre = el('div', { class: 'ais-subpills' });
    const preDefs = [
      ['Uncached Max (100% / 0%)', 1.0, 0.0],
      ['Heavy Agent (45% / 75%)', 0.45, 0.75],
      ['Normal Dev (35% / 70%)', 0.35, 0.70],
      ['Casual Chat (20% / 30%)', 0.20, 0.30],
    ];
    const preBtns = preDefs.map(([lbl, u, c]) => {
      const b = el('button', { type: 'button' }, lbl);
      b.addEventListener('click', () => { state.util = u; state.cacheHit = c; render(); });
      pre.appendChild(b);
      return [u, c, b];
    });
    simBox.appendChild(pre);
    const simTableWrap = el('div');
    simBox.appendChild(simTableWrap);

    const ratesBox = el('div', { hidden: true });
    ratesBox.appendChild(el('div', { class: 'ais-panel-title' }, 'Dec 2026 API Rates ($ / 1M tokens)'));
    const rateTbl = el('table', { class: 'ais-rate-table' });
    let rateRows = '';
    data.apiRates.forEach(r => {
      rateRows += `<tr><td><span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:${PROV_COLOR[r.provider]};margin-right:5px"></span>${r.model}</td>` +
        `<td class="num">${fmtUSDExact(r.input)}</td><td class="num">${fmtUSDExact(r.cachedInput)}</td><td class="num">${fmtUSDExact(r.output)}</td></tr>`;
    });
    rateTbl.innerHTML = `<thead><tr><th>Model</th><th class="num">In</th><th class="num">Cache</th><th class="num">Out</th></tr></thead><tbody>${rateRows}</tbody>`;
    ratesBox.appendChild(rateTbl);

    rightPanel.append(simBox, ratesBox);

    body.innerHTML = '';
    body.append(head, split);

    // Effective multiplier from prompt caching + utilization:
    // Typical coding workload is ~80% input tokens, ~20% output tokens (priced 5x higher -> ~45% of cost is input, ~55% output).
    // Cached input drops by ~95%, so effective cost factor = util * (0.55 + 0.45 * (1 - 0.95 * cacheHit))
    function effectiveFactor() {
      const cacheDiscount = 0.55 + 0.45 * (1 - 0.95 * state.cacheHit);
      return state.util * cacheDiscount;
    }

    const trackedIds = [
      'claude-pro', 'google-ai-pro', 'chatgpt-plus',
      'claude-max', 'google-ai-ultra-5x', 'chatgpt-pro-100',
      'google-ai-ultra-20x', 'claude-ultra', 'chatgpt-pro-200', 'chatgpt-pro-500',
    ];

    function renderLeft() {
      leftPanel.innerHTML = '';
      const hdr = el('div', { class: 'ais-panel-title' });
      hdr.append(
        el('span', null, 'Monthly API-Equivalent Compute'),
        el('span', { style: 'font-weight:500;color:var(--fg-2)' }, `${Math.round(effectiveFactor() * 100)}% of uncached ceiling`)
      );
      leftPanel.appendChild(hdr);

      const plans = trackedIds.map(id => data.plans.find(p => p.id === id));
      const W = 450, rowH = 31, padL = 114, padR = 96, padT = 16, padB = 14;
      const H = padT + plans.length * rowH + padB;
      const plotW = W - padL - padR;
      const maxVal = 11000;
      const eff = effectiveFactor();

      const svg = svgEl('svg', { class: 'ais-svg', viewBox: `0 0 ${W} ${H}` });

      plans.forEach((p, idx) => {
        const y = padT + idx * rowH;
        const rawMax = (p.id === 'google-ai-pro' && state.googleCarbon) ? p.compute.altMax : p.compute.max;
        const effVal = rawMax * eff;

        // Name + 5h lock badge
        svg.appendChild(svgEl('text', {
          x: 2, y: y + 15, fill: 'var(--fg)', 'font-size': 11, 'font-weight': 500,
        }, p.shortName));
        svg.appendChild(svgEl('text', {
          x: padL - 8, y: y + 15, 'text-anchor': 'end',
          fill: p.has5hCap ? 'var(--fg-3)' : 'var(--good)',
          'font-size': 9.2, class: 'mono',
        }, p.has5hCap ? '5h cap' : 'no 5h'));

        // Log-like sqrt scale so $230 and $10,800 are both clearly readable!
        const scale = v => (Math.sqrt(v) / Math.sqrt(maxVal)) * plotW;
        const rawW = scale(rawMax);
        const effW = scale(effVal);
        const barY = y + 4;
        const barH = 15;

        // Track
        svg.appendChild(svgEl('rect', { x: padL, y: barY, width: plotW, height: barH, rx: 3, fill: 'var(--subtle)' }));
        // Uncached ceiling (soft)
        svg.appendChild(svgEl('rect', {
          x: padL, y: barY, width: Math.max(2, rawW), height: barH, rx: 3,
          fill: PROV_COLOR[p.provider], opacity: 0.22,
        }));
        // Effective realized compute (solid)
        svg.appendChild(svgEl('rect', {
          x: padL, y: barY, width: Math.max(2, effW), height: barH, rx: 3,
          fill: PROV_COLOR[p.provider], opacity: 0.9,
        }));
        // Subscription price tick
        const px = padL + scale(p.price);
        svg.appendChild(svgEl('line', {
          x1: px, y1: barY - 2, x2: px, y2: barY + barH + 2,
          stroke: '#ad2111', 'stroke-width': 1.5,
        }));

        // Right labels: effective / ceiling
        svg.appendChild(svgEl('text', {
          x: padL + plotW + 6, y: y + 15, fill: 'var(--fg)', 'font-size': 10.5, 'font-weight': 600, class: 'mono',
        }, fmtUSD(effVal, 0)));
        svg.appendChild(svgEl('text', {
          x: W - 2, y: y + 15, 'text-anchor': 'end', fill: 'var(--fg-3)', 'font-size': 9.5, class: 'mono',
        }, '/' + fmtUSD(rawMax, 0)));
      });

      leftPanel.appendChild(svg);
      leftPanel.appendChild(el('div', { class: 'ais-card-meta', style: 'margin-top:0.35rem' },
        'Sqrt horizontal scale so $20 and $500 tiers stay readable together. Red tick = monthly subscription fee.'));
    }

    function renderRight() {
      simBox.hidden = state.rightTab !== 'sim';
      ratesBox.hidden = state.rightTab !== 'rates';

      const uPct = Math.round(state.util * 100);
      const cPct = Math.round(state.cacheHit * 100);
      o1.textContent = uPct + '%';
      o2.textContent = cPct + '%';
      if (Number(i1.value) !== uPct) i1.value = uPct;
      if (Number(i2.value) !== cPct) i2.value = cPct;

      preBtns.forEach(([u, c, b]) => {
        b.setAttribute('aria-pressed', (Math.abs(state.util - u) < 0.01 && Math.abs(state.cacheHit - c) < 0.01) ? 'true' : 'false');
      });

      const eff = effectiveFactor();
      const cPro = 737 * eff;
      const gPro = (state.googleCarbon ? 173 : 524) * eff;
      const oPlus = 230 * eff;
      const gU20 = 9483 * eff;
      const cUlt = 6892 * eff;
      const o200 = 4330 * eff;

      simTableWrap.innerHTML = `<table class="ais-rate-table"><thead><tr><th>Plan</th><th class="num">Effective/mo</th><th class="num">Compute Mult.</th></tr></thead><tbody>` +
        `<tr><td>Claude Pro ($20)</td><td class="num">${fmtUSD(cPro, 0)}</td><td class="num">${(cPro / 20).toFixed(1)}×</td></tr>` +
        `<tr><td>Google AI Pro ($20)</td><td class="num">${fmtUSD(gPro, 0)}</td><td class="num">${(gPro / 19.99).toFixed(1)}×</td></tr>` +
        `<tr><td>ChatGPT Plus ($20)</td><td class="num">${fmtUSD(oPlus, 0)}</td><td class="num">${(oPlus / 20).toFixed(1)}×</td></tr>` +
        `<tr><td>Google Ultra 20x ($200)</td><td class="num">${fmtUSD(gU20, 0)}</td><td class="num">${(gU20 / 199.99).toFixed(1)}×</td></tr>` +
        `<tr><td>Claude Ultra ($200)</td><td class="num">${fmtUSD(cUlt, 0)}</td><td class="num">${(cUlt / 200).toFixed(1)}×</td></tr>` +
        `<tr><td>ChatGPT Pro 200 ($200)</td><td class="num">${fmtUSD(o200, 0)}</td><td class="num">${(o200 / 200).toFixed(1)}×</td></tr>` +
        `</tbody></table>`;
    }

    function render() {
      carbonBtn.setAttribute('aria-pressed', state.googleCarbon ? 'true' : 'false');
      tabSim.setAttribute('aria-pressed', state.rightTab === 'sim' ? 'true' : 'false');
      tabRates.setAttribute('aria-pressed', state.rightTab === 'rates' ? 'true' : 'false');
      renderLeft();
      renderRight();
    }

    render();
    fig.classList.add('ready');

    registry['ai-compute'] = {
      act(cmd) {
        if (cmd === 'uncached') { state.util = 1.0; state.cacheHit = 0.0; state.rightTab = 'sim'; }
        else if (cmd === 'cached-agent') { state.util = 0.35; state.cacheHit = 0.75; state.rightTab = 'sim'; }
        else if (cmd === 'carbon-pool') { state.googleCarbon = !state.googleCarbon; }
        else if (cmd === 'rate-card') { state.rightTab = 'rates'; }
        render();
      },
    };
  }

  /* =========================================================================
     FIGURE 4: MATCHED API CREDIT ARBITRAGE & ROLLOVER DECAY
     ========================================================================= */
  function mountRebate(fig, data) {
    const body = fig.querySelector('.ais-body');
    const state = {
      apiSpend: 180,     // avg monthly API spend ($0 - $600)
      burstiness: 0.45,  // 0 = flat every month, 1 = spiky launch months
    };

    const head = el('div', { class: 'ais-head' });
    const legend = el('div', { class: 'ais-legend' });
    legend.innerHTML = [
      '<span class="g"><i class="dot"></i>Google (12-mo rollover)</span>',
      '<span class="c"><i class="dot"></i>Claude (expires monthly)</span>',
      '<span class="o"><i class="dot"></i>OpenAI (expires monthly)</span>',
    ].join('');
    const acts = el('div', { class: 'ais-actions' });
    const presetDefs = [
      ['Zero API ($0)', 0, 0],
      ['Steady Dev ($200)', 200, 0],
      ['Spiky Builder ($200)', 200, 0.85],
      ['Heavy Startup ($500)', 500, 0.45],
    ];
    const presetBtns = presetDefs.map(([lbl, sp, bu]) => {
      const b = el('button', { type: 'button' }, lbl);
      b.addEventListener('click', () => { state.apiSpend = sp; state.burstiness = bu; render(); });
      acts.appendChild(b);
      return [sp, bu, b];
    });
    head.append(legend, acts);

    const ctrls = el('div', { class: 'ais-arb-controls' });
    // Persistent sliders for 60fps drag
    const s1 = el('div', { class: 'ais-slider-row' });
    const t1 = el('div', { class: 'ais-slider-top' });
    const oSpend = el('output');
    t1.append(el('span', null, 'Your average monthly API bill'), oSpend);
    const iSpend = el('input', { type: 'range', min: 0, max: 600, step: 10, value: state.apiSpend });
    iSpend.addEventListener('input', () => { state.apiSpend = Number(iSpend.value); render(); });
    s1.append(t1, iSpend);

    const s2 = el('div', { class: 'ais-slider-row' });
    const t2 = el('div', { class: 'ais-slider-top' });
    const oBurst = el('output');
    t2.append(el('span', null, 'Month-to-month spend variance'), oBurst);
    const iBurst = el('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(state.burstiness * 100) });
    iBurst.addEventListener('input', () => { state.burstiness = Number(iBurst.value) / 100; render(); });
    s2.append(t2, iBurst);
    ctrls.append(s1, s2);

    const stage = el('div', { class: 'ais-stage' });
    const kpis = el('div', { class: 'ais-kpis' });

    body.innerHTML = '';
    body.append(head, ctrls, stage, kpis);

    // Deterministic 12-month spend pattern parameterized by average spend & burstiness
    const baseWeights = [0.45, 0.50, 1.95, 0.55, 0.60, 2.15, 0.45, 0.55, 1.85, 0.60, 0.50, 1.85]; // mean = 1.00
    function monthlySpends(avg, burst) {
      return baseWeights.map(w => avg * (1 + burst * (w - 1)));
    }

    // Simulate 12 months of API credit capture
    function simulatePlan(p, avg, burst) {
      const spends = monthlySpends(avg, burst);
      const grant = p.hard.apiCredits;
      const rollsOver = p.apiCreditsRollover === '12-mo rollover';
      let usedTotal = 0;
      let bank = 0;
      spends.forEach(sp => {
        if (rollsOver) {
          bank += grant;
          const used = Math.min(bank, sp);
          bank -= used;
          usedTotal += used;
        } else {
          usedTotal += Math.min(grant, sp);
        }
      });
      const avgUsed = usedTotal / 12;
      const avgWasted = Math.max(0, grant - avgUsed);
      const netCost = Math.max(0, p.price - avgUsed);
      return { avgUsed, avgWasted, netCost, capturePct: grant > 0 ? (avgUsed / grant) * 100 : 0 };
    }

    const creditPlans = [
      'google-ai-pro', 'google-ai-ultra-5x', 'google-ai-ultra-20x',
      'claude-max', 'claude-ultra', 'chatgpt-pro-100', 'chatgpt-pro-200', 'chatgpt-pro-500',
    ].map(id => data.plans.find(p => p.id === id));

    function render() {
      presetBtns.forEach(([sp, bu, b]) => {
        b.setAttribute('aria-pressed', (state.apiSpend === sp && Math.abs(state.burstiness - bu) < 0.01) ? 'true' : 'false');
      });
      oSpend.textContent = fmtUSD(state.apiSpend, 0) + '/mo';
      if (Number(iSpend.value) !== state.apiSpend) iSpend.value = state.apiSpend;
      const bPct = Math.round(state.burstiness * 100);
      const bLbl = state.burstiness < 0.2 ? 'Steady' : state.burstiness > 0.65 ? 'Spiky launches' : 'Moderate swings';
      oBurst.textContent = `${bPct}% (${bLbl})`;
      if (Number(iBurst.value) !== bPct) iBurst.value = bPct;

      // Render SVG chart: Left = Net Effective Subscription Price after API credits; Right = Credit Capture vs Waste
      const W = 780, rowH = 34, padL = 200, padR = 166, padT = 26, padB = 26;
      const H = padT + creditPlans.length * rowH + padB;
      const plotW = W - padL - padR;
      const maxX = 500;

      const svg = svgEl('svg', { class: 'ais-svg', viewBox: `0 0 ${W} ${H}` });
      [0, 100, 200, 300, 400, 500].forEach(v => {
        const x = padL + (v / maxX) * plotW;
        svg.appendChild(svgEl('line', { x1: x, y1: padT - 4, x2: x, y2: H - padB + 4, stroke: 'var(--line)', 'stroke-width': 1, 'stroke-dasharray': v === 0 ? null : '2 3' }));
        svg.appendChild(svgEl('text', { x, y: padT - 10, 'text-anchor': 'middle', fill: 'var(--fg-3)', 'font-size': 10.5, class: 'mono' }, '$' + v));
      });

      const sims = creditPlans.map(p => ({ p, ...simulatePlan(p, state.apiSpend, state.burstiness) }));

      sims.forEach(({ p, avgUsed, avgWasted, netCost }, idx) => {
        const y = padT + idx * rowH;
        const barY = y + 7;
        const barH = 18;

        svg.appendChild(svgEl('circle', { cx: 12, cy: y + 16, r: 4, fill: PROV_COLOR[p.provider] }));
        svg.appendChild(svgEl('text', { x: 23, y: y + 19, fill: 'var(--fg)', 'font-size': 11.8, 'font-weight': 500 }, p.name));
        svg.appendChild(svgEl('text', { x: padL - 10, y: y + 19, 'text-anchor': 'end', fill: 'var(--fg-3)', 'font-size': 10, class: 'mono' }, fmtUSD(p.price, 0)));

        const netW = (netCost / maxX) * plotW;
        const usedW = (avgUsed / maxX) * plotW;

        // Effective Net Cost (dark/muted)
        if (netW > 0.5) {
          svg.appendChild(svgEl('rect', {
            x: padL, y: barY, width: netW, height: barH, rx: 2,
            fill: 'var(--fg)', opacity: 0.82,
          }));
        }
        // Offset by usable API credits (emerald green rebate!)
        if (usedW > 0.5) {
          svg.appendChild(svgEl('rect', {
            x: padL + netW, y: barY, width: usedW, height: barH, rx: 2,
            fill: '#0e9972', opacity: 0.28, stroke: '#0e9972', 'stroke-width': 1, 'stroke-dasharray': '3 2',
          }));
        }

        // Right-side readout
        const rx = padL + plotW + 10;
        svg.appendChild(svgEl('text', {
          x: rx, y: y + 19,
          fill: netCost < 1 ? 'var(--good)' : 'var(--fg)',
          'font-size': 11.2, 'font-weight': 600, class: 'mono',
        }, netCost < 1 ? 'Net $0 (FREE)' : `Net ${fmtUSD(netCost, 0)}/mo`));

        if (avgWasted > 1) {
          svg.appendChild(svgEl('text', {
            x: W - 6, y: y + 19, 'text-anchor': 'end',
            fill: '#b57614', 'font-size': 9.8, class: 'mono',
          }, `−${fmtUSD(avgWasted, 0)} exp`));
        } else if (p.apiCreditsRollover === '12-mo rollover') {
          svg.appendChild(svgEl('text', {
            x: W - 6, y: y + 19, 'text-anchor': 'end',
            fill: '#0155bf', 'font-size': 9.8, class: 'mono',
          }, '12m bank'));
        }
      });

      svg.appendChild(svgEl('text', {
        x: 12, y: H - 6, fill: 'var(--fg-3)', 'font-size': 10.2,
      }, 'Dark bar = net out-of-pocket fee · Dashed green = API credit rebate · Amber = expired monthly waste.'));

      stage.innerHTML = '';
      stage.appendChild(svg);

      // KPIs comparing Claude Ultra vs Google Ultra 20x vs ChatGPT Pro 200
      const cUlt = sims.find(s => s.p.id === 'claude-ultra');
      const gU20 = sims.find(s => s.p.id === 'google-ai-ultra-20x');
      const o500 = sims.find(s => s.p.id === 'chatgpt-pro-500');
      kpis.innerHTML = '';
      [
        ['Claude Ultra / Pro 200 Net', fmtUSD(cUlt.netCost, 0) + '/mo', `${Math.round(cUlt.capturePct)}% of $200 grant captured`],
        ['Monthly Expiration Waste', fmtUSD(cUlt.avgWasted, 0) + '/mo', 'Lost on $200 non-rollover plans'],
        ['Google Ultra 20x Capture', `${Math.round(gU20.capturePct)}%`, `${fmtUSD(gU20.avgUsed, 0)}/mo banked via 12m rollover`],
        ['ChatGPT Pro 500 Net', fmtUSD(o500.netCost, 0) + '/mo', `${fmtUSD(o500.avgWasted, 0)}/mo expires unused`],
      ].forEach(([l, v, s]) => {
        const c = el('div', { class: 'ais-kpi' });
        c.append(el('div', { class: 'ais-kpi-lbl' }, l), el('div', { class: 'ais-kpi-val' }, v), el('div', { class: 'ais-kpi-sub' }, s));
        kpis.appendChild(c);
      });
    }

    render();
    fig.classList.add('ready');

    registry['ai-rebate'] = {
      act(cmd) {
        if (cmd === 'steady-200') { state.apiSpend = 200; state.burstiness = 0.0; }
        else if (cmd === 'spiky-200') { state.apiSpend = 200; state.burstiness = 0.85; }
        else if (cmd === 'zero-api') { state.apiSpend = 0; state.burstiness = 0.0; }
        else if (cmd === 'startup-500') { state.apiSpend = 500; state.burstiness = 0.45; }
        render();
      },
    };
  }

  /* =========================================================================
     FIGURE 5: PERSONAL REALIZED-VALUE CALCULATOR
     ========================================================================= */
  function mountCalculator(fig, data) {
    const body = fig.querySelector('.ais-body');
    const state = Object.assign({}, data.personas[0].state);
    let activePersona = data.personas[0].id;

    const head = el('div', { class: 'ais-head' });
    const sub = el('div', { class: 'ais-subpills', style: 'margin:0' });
    sub.appendChild(el('span', { class: 'ais-sublbl' }, 'Presets'));
    const personaBtns = data.personas.map(per => {
      const b = el('button', { type: 'button', 'aria-pressed': activePersona === per.id ? 'true' : 'false' }, per.label);
      b.addEventListener('click', () => {
        Object.assign(state, per.state);
        activePersona = per.id;
        render();
      });
      sub.appendChild(b);
      return [per.id, b];
    });
    head.appendChild(sub);

    const grid = el('div', { class: 'ais-calc-grid' });
    const inputsBox = el('div', { class: 'ais-calc-inputs' });
    const resultsBox = el('div', { class: 'ais-calc-results' });
    grid.append(inputsBox, resultsBox);

    body.innerHTML = '';
    body.append(head, grid);

    // Compute PERSONALIZED realized value (strictly capped by what YOU need!)
    function realizedValue(p) {
      let v = 0;
      // 1. Storage: capped by your storageTB need at $5/TB (400 GB valued up to $3.99)
      if (state.storageTB > 0 && p.hard.storageTB > 0) {
        const usableTB = Math.min(state.storageTB, p.hard.storageTB);
        v += p.hard.storageTB < 1 ? Math.min(3.99, usableTB * 10) : usableTB * 5.0;
      }
      // 2. YouTube: capped by your YouTube preference
      if (state.youtube === 'lite') v += Math.min(7.99, p.hard.youtube);
      else if (state.youtube === 'family') v += p.hard.youtube;
      // 3. Health
      if (state.health) v += p.hard.health;
      // 4. Home / Nest
      if (state.home === 'std') v += Math.min(10.0, p.hard.home);
      else if (state.home === 'adv') v += p.hard.home;
      // 5. Colab GPUs
      if (state.colab > 0 && p.hard.colabUnits > 0) {
        v += (Math.min(state.colab, p.hard.colabUnits) / 100) * 9.99;
      }
      // 6. Developer API credits (capped by your monthly API spend)
      if (state.apiSpend > 0 && p.hard.apiCredits > 0) {
        v += Math.min(state.apiSpend, p.hard.apiCredits);
      }
      // 7. AI Video (Flow/Veo)
      if (state.videoNeed > 0 && p.media.flowReal > 0) {
        // Scale: 100% video need = wants up to $400/mo of Veo clips
        const targetVideo = state.videoNeed * 400;
        v += Math.min(targetVideo, p.media.flowReal);
      }
      // 8. Voice & Image
      if (state.voiceImage > 0 && p.media.otherReal > 0) {
        const targetVI = state.voiceImage * 100;
        v += Math.min(targetVI, p.media.otherReal);
      }
      // 9. LLM & Coding Agent Compute
      // Scale coding intensity: 0 = casual ($30/mo demand), 0.5 = daily pro ($220/mo), 1.0 = heavy multi-agent ($1,400/mo)
      const demand = 30 + Math.pow(state.coding, 2.2) * 1400;
      const computeCaptured = Math.min(demand, p.compute.real);
      v += computeCaptured;
      return v;
    }

    // Build persistent calculator inputs ONCE so sliders drag smoothly
    const fStor = el('div', { class: 'ais-calc-field' });
    const hStor = el('div', { class: 'ais-calc-field-head' });
    const vStor = el('span', { class: 'val' });
    hStor.append(el('span', null, 'Cloud storage you actually need'), vStor);
    const segStor = el('div', { class: 'ais-seg-row' });
    const storBtns = [0, 1, 2, 5, 20, 30].map(tb => {
      const b = el('button', { type: 'button' }, tb === 0 ? 'None' : tb + ' TB');
      b.addEventListener('click', () => { state.storageTB = tb; activePersona = null; render(); });
      segStor.appendChild(b);
      return [tb, b];
    });
    fStor.append(hStor, segStor);

    const fYT = el('div', { class: 'ais-calc-field' });
    const hYT = el('div', { class: 'ais-calc-field-head' });
    const vYT = el('span', { class: 'val' });
    hYT.append(el('span', null, 'YouTube Premium'), vYT);
    const segYT = el('div', { class: 'ais-seg-row' });
    const ytBtns = [['none', 'No'], ['lite', 'Lite ($8)'], ['family', 'Family ($27)']].map(([k, l]) => {
      const b = el('button', { type: 'button' }, l);
      b.addEventListener('click', () => { state.youtube = k; activePersona = null; render(); });
      segYT.appendChild(b);
      return [k, b];
    });
    fYT.append(hYT, segYT);

    const fHH = el('div', { class: 'ais-calc-field' });
    const checks = el('div', { class: 'ais-checks' });
    const chkHealth = el('label', { class: 'ais-check-pill' });
    const inpH = el('input', { type: 'checkbox' });
    inpH.addEventListener('change', () => { state.health = inpH.checked; activePersona = null; render(); });
    chkHealth.append(inpH, document.createTextNode('Health / Fitbit ($10)'));
    checks.append(chkHealth);

    const segHome = el('div', { class: 'ais-seg-row', style: 'margin-top:0.2rem' });
    const homeBtns = [['none', 'No Nest'], ['std', 'Home Std ($10)'], ['adv', 'Home Adv ($20)']].map(([k, l]) => {
      const b = el('button', { type: 'button' }, l);
      b.addEventListener('click', () => { state.home = k; activePersona = null; render(); });
      segHome.appendChild(b);
      return [k, b];
    });
    fHH.append(checks, segHome);

    function makePersistentSlider(label, min, max, step, onChange) {
      const r = el('div', { class: 'ais-slider-row' });
      const t = el('div', { class: 'ais-slider-top' });
      const out = el('output');
      t.append(el('span', null, label), out);
      const inp = el('input', { type: 'range', min, max, step });
      inp.addEventListener('input', () => { activePersona = null; onChange(Number(inp.value)); render(); });
      r.append(t, inp);
      return { row: r, out, inp };
    }

    const slApi = makePersistentSlider('Monthly developer API spend', 0, 500, 20, v => { state.apiSpend = v; });
    const slColab = makePersistentSlider('Google Colab GPU units needed', 0, 2000, 100, v => { state.colab = v; });
    const slCode = makePersistentSlider('LLM & coding agent intensity', 0, 100, 5, v => { state.coding = v / 100; });
    const slVid = makePersistentSlider('AI video generation (Veo/Flow)', 0, 100, 10, v => { state.videoNeed = v / 100; });
    const slVI = makePersistentSlider('Voice & image generation', 0, 100, 10, v => { state.voiceImage = v / 100; });

    inputsBox.append(fStor, fYT, fHH, slApi.row, slColab.row, slCode.row, slVid.row, slVI.row);

    function syncInputs() {
      vStor.textContent = state.storageTB === 0 ? '0 TB' : state.storageTB + ' TB';
      storBtns.forEach(([tb, b]) => b.setAttribute('aria-pressed', state.storageTB === tb ? 'true' : 'false'));
      vYT.textContent = state.youtube === 'none' ? '$0' : state.youtube === 'lite' ? '$7.99' : '$26.99';
      ytBtns.forEach(([k, b]) => b.setAttribute('aria-pressed', state.youtube === k ? 'true' : 'false'));
      inpH.checked = state.health;
      homeBtns.forEach(([k, b]) => b.setAttribute('aria-pressed', state.home === k ? 'true' : 'false'));

      slApi.out.textContent = fmtUSD(state.apiSpend, 0) + '/mo';
      if (Number(slApi.inp.value) !== state.apiSpend) slApi.inp.value = state.apiSpend;
      slColab.out.textContent = state.colab.toLocaleString() + ' u';
      if (Number(slColab.inp.value) !== state.colab) slColab.inp.value = state.colab;
      const codePct = Math.round(state.coding * 100);
      slCode.out.textContent = state.coding < 0.3 ? 'Light chat' : state.coding < 0.7 ? 'Daily dev' : 'Heavy multi-agent';
      if (Number(slCode.inp.value) !== codePct) slCode.inp.value = codePct;
      const vidPct = Math.round(state.videoNeed * 100);
      slVid.out.textContent = vidPct + '%';
      if (Number(slVid.inp.value) !== vidPct) slVid.inp.value = vidPct;
      const viPct = Math.round(state.voiceImage * 100);
      slVI.out.textContent = viPct + '%';
      if (Number(slVI.inp.value) !== viPct) slVI.inp.value = viPct;
    }

    function renderResults() {
      const scored = data.plans.map(p => {
        const val = realizedValue(p);
        const surplus = val - p.price;
        return { p, val, surplus, mult: val / p.price };
      }).sort((a, b) => b.surplus - a.surplus);

      const best = scored[0];
      const maxPos = Math.max(50, ...scored.map(s => Math.max(0, s.surplus)));
      const maxNeg = Math.max(30, ...scored.map(s => Math.max(0, -s.surplus)));
      const zeroPct = (maxNeg / (maxNeg + maxPos)) * 100;

      resultsBox.innerHTML = '';

      const banner = el('div', { class: 'ais-verdict-banner' });
      const perObj = data.personas.find(x => x.id === activePersona);
      banner.append(
        el('span', { class: 'best-name' }, `Best fit: ${best.p.name} (${fmtUSDExact(best.p.price)}/mo)`),
        el('span', { class: 'best-math' }, `${fmtSignedUSD(best.surplus)}/mo net (${best.mult.toFixed(1)}×)`),
        el('span', { class: 'best-desc' }, perObj ? perObj.desc : `Realizes ${fmtUSD(best.val)}/mo of value tailored to your exact sliders.`)
      );
      resultsBox.appendChild(banner);

      const list = el('div', { class: 'ais-rank-list' });
      scored.forEach((s, idx) => {
        const row = el('div', { class: 'ais-rank-row' + (idx === 0 ? ' top1' : '') });
        const nm = el('div', { class: 'ais-rank-name' });
        nm.append(el('i', { class: 'ais-rank-dot', style: `background:${PROV_COLOR[s.p.provider]}` }), document.createTextNode(s.p.shortName));

        const track = el('div', { class: 'ais-rank-bar-track' });
        track.appendChild(el('div', { class: 'ais-rank-bar-zero', style: `left:${zeroPct.toFixed(1)}%` }));

        if (s.surplus >= 0) {
          const wPct = (s.surplus / (maxNeg + maxPos)) * 100;
          track.appendChild(el('div', {
            class: 'ais-rank-bar-fill',
            style: `left:${zeroPct.toFixed(1)}%;width:${Math.max(1, wPct).toFixed(1)}%;background:${PROV_COLOR[s.p.provider]};opacity:0.86`,
          }));
        } else {
          const wPct = (-s.surplus / (maxNeg + maxPos)) * 100;
          track.appendChild(el('div', {
            class: 'ais-rank-bar-fill',
            style: `left:${(zeroPct - wPct).toFixed(1)}%;width:${Math.max(1, wPct).toFixed(1)}%;background:#ad2111;opacity:0.75`,
          }));
        }

        const valEl = el('div', { class: 'ais-rank-val ' + (s.surplus >= 0 ? 'pos' : 'neg') }, fmtSignedUSD(s.surplus));
        row.append(nm, track, valEl);
        list.appendChild(row);
      });
      resultsBox.appendChild(list);
    }

    function render() {
      personaBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', activePersona === id ? 'true' : 'false'));
      syncInputs();
      renderResults();
    }

    render();
    fig.classList.add('ready');

    registry['ai-calculator'] = {
      act(cmd) {
        const found = data.personas.find(per => per.id === cmd);
        if (found) {
          Object.assign(state, found.state);
          activePersona = found.id;
          render();
        }
      },
    };
  }

  /* =========================================================================
     FIGURE 6: COMPLETE 12-PLAN CAPABILITY & UNPRICED PERKS MATRIX
     ========================================================================= */
  function mountMatrix(fig, data) {
    const body = fig.querySelector('.ais-body');
    const state = {
      provider: 'all',
      sortKey: 'real',
      sortDir: -1,
    };

    const head = el('div', { class: 'ais-head' });
    const filters = el('div', { class: 'ais-actions', style: 'margin-left:0' });
    const fBtns = [
      ['all', 'All 12 Plans'],
      ['google', 'Google AI'],
      ['anthropic', 'Claude'],
      ['openai', 'OpenAI'],
    ].map(([id, lbl]) => {
      const b = el('button', { type: 'button', 'aria-pressed': state.provider === id ? 'true' : 'false' }, lbl);
      b.addEventListener('click', () => { state.provider = id; render(); });
      filters.appendChild(b);
      return [id, b];
    });
    head.appendChild(filters);
    head.appendChild(el('span', { class: 'ais-card-meta' }, 'Click any column header to sort'));

    const wrap = el('div', { class: 'ais-matrix-wrap' });
    body.innerHTML = '';
    body.append(head, wrap);

    const cols = [
      { key: 'name', label: 'Plan', num: false, get: p => p.name },
      { key: 'price', label: 'Price', num: true, get: p => p.price },
      { key: 'hard', label: 'Hard Floor', num: true, get: p => p.totals.hard },
      { key: 'real', label: 'Realistic', num: true, get: p => p.totals.real },
      { key: 'max', label: 'Max Cap', num: true, get: p => p.totals.max },
      { key: 'api', label: 'API Credits', num: true, get: p => p.hard.apiCredits },
      { key: 'cap', label: '5h Wall', num: false, get: p => (p.has5hCap ? 1 : 0) },
      { key: 'model', label: 'Flagship & Coding', num: false, get: p => p.primaryModel },
    ];

    function render() {
      fBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', state.provider === id ? 'true' : 'false'));
      const list = data.plans
        .filter(p => state.provider === 'all' || p.provider === state.provider)
        .slice()
        .sort((a, b) => {
          const col = cols.find(c => c.key === state.sortKey) || cols[3];
          const av = col.get(a), bv = col.get(b);
          if (typeof av === 'string') return av.localeCompare(bv) * state.sortDir;
          return (av - bv) * state.sortDir;
        });

      const tbl = el('table', { class: 'ais-matrix' });
      const thead = el('thead');
      const trH = el('tr');
      cols.forEach(c => {
        const arrow = state.sortKey === c.key ? (state.sortDir > 0 ? ' ↑' : ' ↓') : '';
        const th = el('th', { class: c.num ? 'num' : '' }, c.label + arrow);
        th.addEventListener('click', () => {
          if (state.sortKey === c.key) state.sortDir *= -1;
          else { state.sortKey = c.key; state.sortDir = c.num ? -1 : 1; }
          render();
        });
        trH.appendChild(th);
      });
      thead.appendChild(trH);

      const tbody = el('tbody');
      list.forEach(p => {
        const tr = el('tr');
        const tdName = el('td');
        tdName.innerHTML = `<span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${PROV_COLOR[p.provider]};margin-right:6px"></span><strong>${p.name}</strong>` +
          (p.ads ? ' <span class="badge-warn">Ads</span>' : '');
        const tdPrice = el('td', { class: 'num' }, fmtUSDExact(p.price));
        const tdHard = el('td', { class: 'num' }, p.totals.hard > 0 ? `<strong>${fmtUSDExact(p.totals.hard)}</strong>` : '<span style="color:var(--fg-3)">$0.00</span>');
        tdHard.innerHTML = p.totals.hard > 0 ? `<strong>${fmtUSDExact(p.totals.hard)}</strong>` : '<span style="color:var(--fg-3)">$0.00</span>';
        const tdReal = el('td', { class: 'num' }, `${fmtUSD(p.totals.real)} (${fmtMult(p.totals.real, p.price)})`);
        const tdMax = el('td', { class: 'num' }, fmtUSD(p.totals.max));
        const tdApi = el('td', { class: 'num' });
        tdApi.innerHTML = p.hard.apiCredits > 0
          ? `${fmtUSD(p.hard.apiCredits, 0)} <span class="${p.apiCreditsRollover === '12-mo rollover' ? 'badge-yes' : 'badge-no'}">${p.apiCreditsRollover === '12-mo rollover' ? '12m' : '1m'}</span>`
          : '<span style="color:var(--fg-3)">—</span>';
        const tdCap = el('td');
        tdCap.innerHTML = p.has5hCap ? '<span class="badge-no">5h cap</span>' : '<span class="badge-yes">No 5h</span>';
        const tdMod = el('td', null, `${p.primaryModel} · ${p.codingTool}`);
        tr.append(tdName, tdPrice, tdHard, tdReal, tdMax, tdApi, tdCap, tdMod);
        tbody.appendChild(tr);
      });

      tbl.append(thead, tbody);
      wrap.innerHTML = '';
      wrap.appendChild(tbl);
    }

    render();
    fig.classList.add('ready');

    registry['ai-matrix'] = {
      act(cmd) {
        if (cmd.startsWith('filter-')) { state.provider = cmd.slice(7); render(); }
        else if (cmd.startsWith('sort-')) { state.sortKey = cmd.slice(5); state.sortDir = -1; render(); }
      },
    };
  }

  /* =========================================================================
     BOOT & PROSE .act WIRE-UP
     ========================================================================= */
  const MOUNTERS = {
    landscape: mountLandscape,
    anatomy: mountAnatomy,
    compute: mountCompute,
    rebate: mountRebate,
    calculator: mountCalculator,
    matrix: mountMatrix,
  };

  function boot() {
    const figs = Array.prototype.slice.call(document.querySelectorAll('figure.fig.ais[data-ais]'));
    if (!figs.length) return;
    const src = figs[0].getAttribute('data-src');
    if (!src) return;

    fetch(src)
      .then(r => {
        if (!r.ok) throw new Error('Failed to load ' + src);
        return r.json();
      })
      .then(data => {
        figs.forEach(fig => {
          const kind = fig.getAttribute('data-ais');
          const fn = MOUNTERS[kind];
          if (fn) fn(fig, data);
        });
      })
      .catch(err => {
        figs.forEach(fig => {
          const b = fig.querySelector('.ais-body');
          if (b) b.textContent = 'Could not load subscription data: ' + err.message;
        });
      });

    // Wire up interactive prose links <a class="act" href="#ai-..." data-do="...">
    document.querySelectorAll('.post-content a.act[data-do]').forEach(link => {
      link.addEventListener('click', evt => {
        const href = link.getAttribute('href') || '';
        const targetId = href.replace(/^#/, '');
        const cmd = link.getAttribute('data-do');
        if (!targetId || !registry[targetId]) return;
        evt.preventDefault();
        registry[targetId].act(cmd);
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
