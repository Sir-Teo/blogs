(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const first = byId('ex-arcs');
  if (!first) return;
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (en, cn) => zh ? cn : en;
  const days = n => t(n + (n === 1 ? ' day' : ' days'), n + ' 天');
  function mount(fig, html) {
    const root = document.createElement('div');
    root.innerHTML = html;
    fig.prepend(root);
    fig.classList.add('ready');
    return root;
  }

  function scale(label, min, max) {
    return `<div class="ex-tools"><div class="ex-scale">${label} <output></output>
      <input type="range" aria-label="${label}" min="${min}" max="${max}"></div>
    </div>`;
  }

  function slider(root, initial, draw) {
    const range = root.querySelector('input[type=range]');
    function set(value) {
      range.value = value;
      const n = range.valueAsNumber;
      root.querySelector('output').textContent = days(n);
      range.setAttribute('aria-valuetext', days(n));
      draw(n);
    }
    range.oninput = () => set(range.value);
    set(initial);
    return set;
  }

  // Keep the x scale linear. Stagger arcs ending close together so a batch
  // of consecutive starts still resolves into separate curves on a phone.
  function arcs(data) {
    const root = mount(first, scale(t('At least', '至少提前'), 0, 150) +
      '<svg class="ex-fan" aria-hidden="true"></svg><div class="ex-screen" aria-live="polite"></div>');
    const svg = root.querySelector('svg');
    const years = data.map(y => y.leads);
    let left, span, limit;
    const x = n => left + span * n / 150;
    function draw(n) {
      limit = n;
      const w = Math.round(svg.getBoundingClientRect().width);
      if (!w) return;
      const small = w < 520;
      left = small ? 41 : 64;
      span = w - left - (small ? 57 : 82);
      const row = small ? 83 : 95;
      const base = row * 4 + 8;
      const height = base + 49;
      const dot = small ? 2.6 : 3.5;
      const label = (px, py, value, cls = '', anchor = 'middle') =>
        `<text x="${px}" y="${py}" class="${cls}" text-anchor="${anchor}">${value}</text>`;
      svg.setAttribute('viewBox', `0 0 ${w} ${height}`);
      let html = '';
      for (let tick = 0; tick <= 150; tick += w < 360 ? 50 : 30) {
        html += `<path d="M${x(tick)},25 V${base}" stroke="var(--line)" stroke-dasharray="2 4"/>`;
        html += label(x(tick), base + 41, tick);
      }
      const stats = [];
      years.forEach((values, i) => {
        const y = row * (i + 1) + 8;
        const count = values.filter(d => d >= n).length;
        stats.push(`${data[i].year}  ${count} / ${values.length}`);
        html += label(0, y - 5, data[i].year, 'ex-year', 'start') +
          label(w - 1, y - 5, count + ' / ' + values.length, 'ex-count', 'end') +
          `<path d="M${left} ${y} h${span}" stroke="var(--line-2)"/>`;
        let prev = 0;
        const layers = [];
        values.forEach(d => {
          const end = x(d);
          const h = Math.max(prev + (small ? 2.1 : 2.6), Math.sqrt(d / 150) * row * .55);
          const color = d >= n ? 'var(--accent)' : '#aebbc7';
          if (d) {
            html += `<path d="M${left} ${y} C${left + (end-left)*.18} ${y - 4*h/3} ${end - (end-left)*.18} ${y - 4*h/3} ${end} ${y}"
              stroke="${color}" stroke-width="${small ? 1.15 : 1.45}" opacity=".79" fill="none"/>`;
            prev = h;
          }
          let layer = layers.findIndex(last => end - last > 2 * dot + 1);
          if (layer < 0) layer = layers.length;
          layers[layer] = end;
          html += `<circle cx="${end}" cy="${y + 1 + layer*(2*dot+1)}" r="${dot}" fill="${color}" stroke="white" stroke-width=".7"/>`;
        });
      });
      html += `<path d="M${x(n)} 24 V${base+11}" stroke="var(--amber)" stroke-width="1.4"/>
       <circle cx="${x(n)}" cy="24" r="3.5" fill="var(--amber)"/>` + label(x(n), 14, days(n), 'ex-pin');
      svg.innerHTML = html;
      root.querySelector('.ex-screen').textContent = stats.join(', ');
    }
    const set = slider(root, 30, draw);
    const move = e => set(Math.round((e.clientX - svg.getBoundingClientRect().left - left) * 150 / span));
    svg.onpointerdown = e => {
      if (e.button !== 0) return;
      svg.setPointerCapture(e.pointerId);
      move(e);
    };
    svg.onpointermove = e => { if (svg.hasPointerCapture(e.pointerId)) move(e); };
    new ResizeObserver(() => draw(limit)).observe(root);
  }

  fetch(first.dataset.src).then(r => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(data => {
    arcs(data);
  }).catch(error => {
    console.error(error);
    window.figureFailed(first);
  });
})();
