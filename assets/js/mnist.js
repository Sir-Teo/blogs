(function () {
  'use strict';

  const first = document.getElementById('mn-typos');
  const pct = n => (n / 100).toFixed(2) + '%';
  const number = n => n.toLocaleString('en-US');
  const guess = scores => scores.indexOf(Math.min(...scores));
  const digits = Array.from({ length: 10 }, (_, i) => i);
  const translate = window.zhT || String;

  function bitmap(canvas, values, scale = 255, signed = false) {
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(28, 28);
    values.forEach((v, i) => {
      const ink = !signed ? [40, 40, 40] : v < 0 ? [194, 80, 10] : [1, 85, 191];
      image.data.set([...ink, Math.abs(v) * 255 / scale], 4 * i);
    });
    ctx.putImageData(image, 0, 0);
  }

  function buttons(group, labels, choose, initial) {
    const nodes = labels.map((label, i) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.onclick = () => select(i);
      group.append(button);
      return button;
    });
    function select(index) {
      nodes.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
      choose(index);
    }
    select(initial);
    return select;
  }

  function typos(body, data) {
    body.innerHTML = `
      <div class="q-tabs"></div>
      <div class="mn-result" aria-live="polite">
        <span class="mn-prefix" data-no-zh></span>
        <div><div class="q-num"></div><div class="q-label"></div></div>
      </div>
      <div class="mn-strip"></div>`;
    const cells = data.flips.map(i => {
      const cell = document.createElement('div');
      cell.innerHTML = '<canvas width="28" height="28"></canvas><span></span>';
      bitmap(cell.firstChild, data.pixels[i]);
      body.querySelector('.mn-strip').append(cell);
      return cell;
    });
    const prefixes = ['+0G', '+GG', '+G0', '0+G'];
    buttons(body.querySelector('.q-tabs'), ['Original', 'One typo', 'Two typos', 'Swap + and 0'], i => {
      const prefix = prefixes[i], key = prefix + data.key.slice(3);
      const { correct, changed } = data.variants[prefix];
      const label = body.querySelector('.mn-prefix');
      label.replaceChildren();
      [...key.slice(0, 6)].forEach((letter, j) => {
        const el = document.createElement('span');
        el.textContent = letter;
        if (letter !== data.key[j]) el.className = 'mn-changed';
        label.append(el);
      });
      label.append('…');
      body.querySelector('.q-num').textContent = pct(correct);
      body.querySelector('.q-label').textContent = number(changed) + ' guesses changed';
      cells.forEach((cell, j) => {
        const pixels = data.pixels[data.flips[j]];
        const original = guess(mnistScores(pixels, data.key));
        const prediction = guess(mnistScores(pixels, key));
        cell.firstChild.setAttribute('aria-label', 'Handwritten ' + original);
        cell.lastChild.textContent = prediction;
        cell.classList.toggle('mn-changed', prediction !== original);
      });
    }, 0);
  }

  function features(body, data) {
    body.innerHTML = `
      <div class="q-tabs mn-digits" role="group" aria-label="Choose a digit"></div>
      <div class="mn-process">
        <canvas width="28" height="28"></canvas>
        <span aria-hidden="true">→</span>
        <div class="mn-planes" aria-hidden="true"></div>
        <span aria-hidden="true">→</span>
        <div class="mn-values"></div>
      </div>`;
    const views = Array.from({ length: 6 }, () => {
      const plane = document.createElement('canvas');
      plane.width = plane.height = 28;
      body.querySelector('.mn-planes').append(plane);
      const row = document.createElement('div');
      row.innerHTML = '<span></span><i></i><span></span>';
      body.querySelector('.mn-values').append(row);
      return { plane, row };
    });
    buttons(body.querySelector('.mn-digits'), digits, digit => {
      const pixels = data.pixels[data.examples[digit]];
      const input = body.querySelector('canvas');
      input.setAttribute('aria-label', 'Handwritten ' + digit);
      bitmap(input, pixels);
      const { planes, features } = mnistFeatures(pixels);
      const scale = Math.max(...planes.map(Math.abs));
      const largest = Math.max(...features.slice(0, 6).map(Math.abs));
      views.forEach(({ plane, row }, j) => {
        bitmap(plane, planes.filter((_, i) => i % 6 === j), scale, true);
        const v = features[j];
        row.firstChild.textContent = (j + 1) + ' · ' + data.key[j];
        row.lastChild.textContent = v.toFixed(2);
        row.style.setProperty('--extent', (50 * Math.abs(v) / largest) + '%');
        row.classList.toggle('mn-negative', v < 0);
      });
    }, 2);
  }

  function edits(body, data) {
    body.innerHTML = `
      <div class="mn-counts" aria-live="polite"><span class="q-num"></span><div><div class="q-label"></div><div class="mn-mode"></div></div></div>
      <canvas class="mn-plot" role="img" aria-label="Test accuracy by character position"></canvas>
      <div class="q-bar">
        <label><span>Position</span> <select class="q-pick"></select></label>
        <label><span>Replacement</span> <select class="q-pick"></select></label>
        <button class="q-btn">Try the comma</button>
      </div>`;
    const [position, replacement] = body.querySelectorAll('select');
    const display = c => c === ' ' ? translate('space') : c;
    [...data.key].forEach((c, i) => position.add(new Option((i + 1) + ' · ' + display(c), i)));
    const plot = body.querySelector('canvas');
    const left = 44, right = 12;

    function draw() {
      const i = +position.value, j = +replacement.value;
      const [correct, changed, mode, frequency] = data.edits[i][j];
      body.querySelector('.q-num').textContent = pct(correct);
      body.querySelector('.q-label').textContent = number(correct) + ' right · ' + number(changed) + ' guesses changed';
      body.querySelector('.mn-mode').textContent = 'Top guess · ' + mode + ' on ' + number(frequency) + ' images';
      const width = plot.clientWidth, height = plot.clientHeight;
      const ratio = window.devicePixelRatio || 1;
      plot.width = width * ratio;
      plot.height = height * ratio;
      const ctx = plot.getContext('2d');
      ctx.scale(ratio, ratio);
      ctx.font = '12px ' + getComputedStyle(body).fontFamily;
      const step = (width - left - right) / 57;
      const x = k => left + (k + 0.5) * step;
      const y = n => 12 + (1 - n / 10000) * (height - 40);
      ctx.textAlign = 'right';
      for (const n of [0, 2500, 5000, 7500, 10000]) {
        ctx.fillStyle = '#eeece9';
        ctx.fillRect(left, y(n), width - left - right, 1);
        ctx.fillStyle = '#5f5c59';
        ctx.fillText(n / 100 + '%', left - 7, y(n) + 4);
      }
      ctx.textAlign = 'center';
      for (const pos of [1, 10, 20, 30, 40, 50, 57]) ctx.fillText(pos, x(pos - 1), height - 6);
      function dot(k, n, r, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x(k), y(n), r, 0, Math.PI * 2);
        ctx.fill();
      }
      data.edits.forEach((column, k) => column.forEach(([n], m) => {
        if (data.key[k] !== data.alphabet[m]) dot(k, n, 1.5, k === i ? '#0155bf' : '#55534f46');
      }));
      dot(i, correct, 6, 'white');
      dot(i, correct, 4.5, '#c2500a');
    }

    function choose(i, char) {
      position.value = i;
      replacement.replaceChildren();
      let worst = Infinity;
      data.edits[i].forEach(([n], j) => {
        const c = data.alphabet[j];
        if (c === data.key[i]) return;
        replacement.add(new Option(display(c) + ' · ' + pct(n), j));
        if (n < worst) {
          worst = n;
          replacement.value = j;
        }
      });
      if (char) replacement.value = data.alphabet.indexOf(char);
      draw();
    }
    position.onchange = () => choose(+position.value);
    replacement.onchange = draw;
    plot.onclick = e => {
      const i = Math.floor(57 * (e.offsetX - left) / (plot.clientWidth - left - right));
      if (i >= 0 && i < 57) choose(i);
    };
    body.querySelector('button').onclick = () => choose(41, ',');
    choose(0);
    new ResizeObserver(draw).observe(plot);
  }

  function shifted(pixels, dx, dy) {
    const out = new Uint8Array(784);
    pixels.forEach((v, i) => {
      const x = i % 28 + dx, y = Math.floor(i / 28) + dy;
      if (x >= 0 && x < 28 && y >= 0 && y < 28) out[y * 28 + x] = v;
    });
    return out;
  }

  function recenter(pixels) {
    let mass = 0, x = 0, y = 0;
    pixels.forEach((v, i) => {
      mass += v;
      x += v * (i % 28);
      y += v * Math.floor(i / 28);
    });
    // Match np.rint for exact half-pixel ties.
    const round = v => Math.abs(v % 1) === 0.5 ? 2 * Math.round(v / 2) : Math.round(v);
    return mass ? shifted(pixels, round(14 - x / mass), round(14 - y / mass)) : pixels;
  }

  function drawing(body, data) {
    body.innerHTML = `
      <div class="q-tabs mn-digits" role="group" aria-label="Choose a digit"></div>
      <div class="mn-pad">
        <div>
          <canvas width="28" height="28" aria-label="Draw a digit"></canvas>
          <button class="q-btn">Clear</button>
        </div>
        <div>
          <div class="q-label">Model’s guess</div><div class="q-num" aria-live="polite"></div>
          <div class="mn-shifts" aria-hidden="true"></div>
          <div class="q-say" aria-live="polite"></div>
        </div>
      </div>
      <div class="q-bar">
        <label class="q-slide"><span>Shift down</span><input type="range" min="-4" max="4" value="0"><b></b></label>
        <label><input type="checkbox"> <span>Recenter</span></label>
      </div>`;
    const canvas = body.querySelector('canvas');
    const [offset, center] = body.querySelectorAll('input');
    const bars = data.shifts.map(({ dy }) => {
      const bar = document.createElement('div');
      bar.innerHTML = '<i></i><span>' + dy + '</span>';
      body.querySelector('.mn-shifts').append(bar);
      return bar;
    });

    let original, last;
    function render() {
      const dy = +offset.value, field = center.checked ? 'recentered' : 'correct';
      const moved = shifted(original, 0, dy);
      const pixels = center.checked ? recenter(moved) : moved;
      bitmap(canvas, pixels);
      body.querySelector('.q-num').textContent = pixels.some(Boolean) ? guess(mnistScores(pixels, data.key)) : '–';
      body.querySelector('b').textContent = dy + ' px';
      bars.forEach((bar, i) => {
        bar.firstChild.style.height = pct(data.shifts[i][field]);
        bar.classList.toggle('mn-selected', dy === data.shifts[i].dy);
      });
      body.querySelector('.q-say').textContent = pct(data.shifts[dy + 4][field]) + ' on MNIST';
    }
    function reset(digit) {
      original = digit < 0 ? new Uint8Array(784) : data.pixels[data.examples[digit]];
      offset.value = 0;
      center.checked = false;
      render();
    }
    offset.oninput = center.onchange = render;
    const select = buttons(body.querySelector('.mn-digits'), digits, reset, 2);
    body.querySelector('.q-btn').onclick = () => select(-1);

    function stroke(e) {
      const rect = canvas.getBoundingClientRect();
      const x = 28 * (e.clientX - rect.left) / rect.width;
      const y = 28 * (e.clientY - rect.top) / rect.height;
      if (!last) last = { x, y };
      const dx = x - last.x, dy = y - last.y;
      const steps = Math.max(1, Math.ceil(2 * Math.hypot(dx, dy)));
      for (let step = 1; step <= steps; step++) {
        const cx = last.x + dx * step / steps, cy = last.y + dy * step / steps;
        original.forEach((v, i) => {
          const r = Math.hypot(i % 28 + 0.5 - cx, Math.floor(i / 28) + 0.5 - cy);
          original[i] = Math.max(v, Math.min(255, 255 * (1.8 - r)));
        });
      }
      last = { x, y };
      render();
    }
    canvas.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      if (body.querySelector('[aria-pressed="true"]')) select(-1);
      offset.value = 0;
      center.checked = false;
      canvas.setPointerCapture(e.pointerId);
      last = null;
      stroke(e);
    };
    canvas.onpointermove = e => { if (canvas.hasPointerCapture(e.pointerId) && e.isPrimary && last) stroke(e); };
    canvas.onlostpointercapture = () => { last = null; };
  }

  const figures = { 'mn-typos': typos, 'mn-features': features, 'mn-edits': edits, 'mn-draw': drawing };
  fetch(first.dataset.src).then(response => {
    if (!response.ok) throw new Error(response.statusText);
    return response.json();
  }).then(data => {
    for (const id of Object.keys(data.pixels)) {
      data.pixels[id] = Uint8Array.from(atob(data.pixels[id]), c => c.charCodeAt(0));
    }
    for (const [id, mount] of Object.entries(figures)) {
      const fig = document.getElementById(id);
      mount(fig.querySelector('.mn-body'), data);
      fig.classList.add('ready');
    }
  }).catch(error => {
    console.error(error);
    document.querySelectorAll('.mn:not(.ready)').forEach(figureFailed);
  });
})();
