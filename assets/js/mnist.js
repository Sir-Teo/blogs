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
      const strength = Math.abs(v) / scale;
      image.data.set([...ink, 255 * (signed ? Math.sqrt(strength) : strength)], 4 * i);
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

  // A regular lattice fills a hand-lettered stroke. Keep exactly as many dots
  // as there are test images of the digit, then fill errors from the bottom up.
  const strokes = [
    'M50 15C17 15 17 85 50 85S83 15 50 15',
    'M29 30L52 15V85M28 85H76',
    'M25 33C26 8 77 8 74 35Q73 47 53 60L25 84H77',
    'M26 24Q35 13 53 15C80 16 80 46 48 48C85 45 82 85 51 85Q33 85 23 72',
    'M62 85V15H57L21 63H81',
    'M73 16H32L28 49C57 30 84 49 72 73C64 89 35 89 24 75',
    'M68 15Q25 31 26 62C27 93 75 93 75 62C75 36 35 34 26 62',
    'M23 17H77Q49 47 36 84',
    'M50 48C19 48 22 14 50 14S81 48 50 48C15 48 16 86 50 86S85 48 50 48',
    'M32 85Q75 69 74 38C73 7 25 7 25 38C25 64 65 66 74 38'
  ];

  function dotGlyph(digit, count, canvas) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', strokes[digit]);
    const points = [];
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 56; x++) {
        points.push({ x: 1.8 * (x + (y % 2) / 2), y: 1.56 * y, distance: Infinity });
      }
    }
    const length = path.getTotalLength();
    for (let s = 0; s <= length; s += 0.75) {
      const { x, y } = path.getPointAtLength(s);
      const row = Math.round(y / 1.56);
      for (let i = Math.max(0, row - 10) * 56; i < Math.min(64, row + 11) * 56; i++) {
        const p = points[i];
        p.distance = Math.min(p.distance, (x - p.x) ** 2 + (y - p.y) ** 2);
      }
    }
    const dots = points.sort((a, b) => a.distance - b.distance).slice(0, count);
    dots.sort((a, b) => a.y - b.y || a.x - b.x);
    const ctx = canvas.getContext('2d');
    ctx.scale(4, 4);
    const colors = ['#0155bf', '#c2500a'];
    let previous = count, frame;
    function paint(correct) {
      ctx.clearRect(0, 0, 100, 100);
      for (let side = 0; side < 2; side++) {
        ctx.fillStyle = colors[side];
        ctx.beginPath();
        for (let i = side ? correct : 0; i < (side ? count : correct); i++) {
          const { x, y } = dots[i];
          ctx.moveTo(x + 0.77, y);
          ctx.arc(x, y, 0.77, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      previous = correct;
    }
    return correct => {
      cancelAnimationFrame(frame);
      if (!canvas.dataset.drawn || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        canvas.dataset.drawn = '1';
        paint(correct);
        return;
      }
      if (previous === correct) return;
      const start = performance.now(), from = previous;
      function step(now) {
        const t = Math.min(1, Math.max(0, (now - start) / 420));
        paint(Math.round(from + (correct - from) * t * t * (3 - 2 * t)));
        if (t < 1) frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    };
  }

  function typos(body, data) {
    body.innerHTML = `
      <div class="q-tabs"></div>
      <div class="mn-result" aria-live="polite">
        <span class="mn-prefix" data-no-zh></span>
        <div><div class="q-num"></div><div class="q-label"></div></div>
      </div>
      <div class="mn-glyphs" role="group" aria-label="Choose a digit"></div>
      <div class="mn-inspect" aria-live="polite">
        <div class="mn-example"><canvas width="28" height="28"></canvas> → <strong></strong></div>
        <div><div class="mn-rate"></div><div class="mn-miss"></div></div>
      </div>`;
    const prefixes = ['+0G', '+GG', '+G0', '0+G'];
    let selected = 7, prefix;
    const glyphs = digits.map(d => {
      const button = document.createElement('button');
      button.innerHTML = '<canvas width="400" height="400"></canvas><span></span>';
      const total = data.variants[prefixes[0]].confusion[d].reduce((a, b) => a + b);
      const paint = dotGlyph(d, total, button.firstChild);
      button.onclick = () => { selected = d; inspect(); };
      body.querySelector('.mn-glyphs').append(button);
      return { button, paint, total };
    });
    function inspect() {
      glyphs.forEach(({ button }, d) => button.setAttribute('aria-pressed', d === selected));
      const row = data.variants[prefix].confusion[selected];
      const other = row.map((n, i) => i === selected ? -1 : n);
      const mistake = other.indexOf(Math.max(...other));
      const canvas = body.querySelector('.mn-example canvas');
      const pixels = data.pixels[data.examples[selected]];
      bitmap(canvas, pixels);
      canvas.setAttribute('aria-label', 'Handwritten ' + selected);
      const prediction = guess(mnistScores(pixels, prefix + data.key.slice(3)));
      const label = body.querySelector('.mn-example strong');
      label.textContent = prediction;
      label.classList.toggle('mn-changed', prediction !== selected);
      body.querySelector('.mn-rate').textContent = number(row[selected]) + ' of ' + number(glyphs[selected].total) + ' correct';
      body.querySelector('.mn-miss').textContent = number(row[mistake]) + ' mistaken for ' + mistake;
    }
    buttons(body.querySelector('.q-tabs'), ['Original', 'One typo', 'Two typos', 'Swap + and 0'], i => {
      prefix = prefixes[i];
      const { correct, changed, confusion } = data.variants[prefix];
      const label = body.querySelector('.mn-prefix');
      label.replaceChildren();
      [...(prefix + data.key.slice(3, 6))].forEach((letter, j) => {
        const el = document.createElement('span');
        el.textContent = letter;
        if (letter !== data.key[j]) el.className = 'mn-changed';
        label.append(el);
      });
      label.append('…');
      body.querySelector('.q-num').textContent = pct(correct);
      body.querySelector('.q-label').textContent = number(changed) + ' guesses changed';
      glyphs.forEach(({ button, paint, total }, d) => {
        const n = confusion[d][d];
        paint(n);
        button.lastChild.textContent = (100 * n / total).toFixed(1) + '%';
        button.setAttribute('aria-label', d + ' · ' + number(n) + ' of ' + number(total) + ' correct');
      });
      inspect();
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
      const ratio = Math.max(2, window.devicePixelRatio || 1);
      plot.width = width * ratio;
      plot.height = height * ratio;
      const ctx = plot.getContext('2d');
      ctx.scale(ratio, ratio);
      ctx.font = '12px ' + getComputedStyle(body).fontFamily;
      const step = (width - left - right) / 57;
      const x = k => left + (k + 0.5) * step;
      const y = n => 15 + (1 - n / 10000) * (height - 62);
      ctx.textAlign = 'right';
      for (const n of [0, 2500, 5000, 7500, 10000]) {
        ctx.fillStyle = '#eeece9';
        ctx.fillRect(left, y(n), width - left - right, 1);
        ctx.fillStyle = '#5f5c59';
        ctx.fillText(n / 100 + '%', left - 7, y(n) + 4);
      }
      ctx.textAlign = 'center';
      for (const pos of [1, 10, 20, 30, 40, 50, 57]) ctx.fillText(pos, x(pos - 1), height - 4);
      const mono = getComputedStyle(body).getPropertyValue('--font-mono');
      ctx.font = '14px ' + mono;
      ctx.fillStyle = '#e8f1ff';
      ctx.fillRect(x(i) - step / 2, y(10000), step, y(0) - y(10000));
      ctx.fillStyle = '#5f5c59';
      // At narrow widths, show just the selected letter along the axis.
      [...data.key].forEach((c, k) => {
        if (step >= 10 || k === i) {
          ctx.fillStyle = k === i ? '#c2500a' : '#5f5c59';
          ctx.fillText(c === ' ' ? '␣' : c, x(k), height - 25);
        }
      });
      function dot(k, n, r, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x(k), y(n), r, 0, Math.PI * 2);
        ctx.fill();
      }
      data.edits.forEach((column, k) => column.forEach(([n], m) => {
        if (data.key[k] === data.alphabet[m]) return;
        // A fixed horizontal displacement separates overlapping edits in one column.
        const jitter = step >= 8 ? ((m * 37 % 93) / 93 - 0.5) * 0.55 : 0;
        dot(k + jitter, n, step >= 8 ? 1.85 : 1.3, k === i ? '#0155bf' : '#0155bf55');
      }));
      dot(i, correct, 6, 'white');
      dot(i, correct, 4.5, '#c2500a');
      const symbol = c => c === ' ' ? '␣' : c;
      const tag = symbol(data.key[i]) + ' → ' + symbol(data.alphabet[j]);
      const lx = x(i) + (i < 29 ? 35 : -35);
      ctx.fillStyle = '#fff';
      ctx.fillRect(lx - 24, y(correct) - 10, 48, 20);
      ctx.fillStyle = '#a8450a';
      ctx.fillText(tag, lx, y(correct) + 5);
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
        <div class="mn-paper">
          <canvas width="28" height="28" aria-label="Draw a digit"></canvas>
          <div class="mn-answer" aria-live="polite">
            <span class="q-label">Model’s guess</span><span class="q-num"></span>
          </div>
        </div>
        <div class="mn-field">
          <div class="mn-map" role="group" aria-label="Move the digit with the arrow keys"></div>
          <div class="mn-answer">
            <span class="mn-offset"></span><span class="q-say" aria-live="polite"></span>
          </div>
        </div>
      </div>
      <div class="q-bar">
        <button class="q-btn">Clear</button>
        <button class="q-btn">Reset shift</button>
        <label><input type="checkbox"> <span>Recenter</span></label>
      </div>`;
    const canvas = body.querySelector('canvas');
    const center = body.querySelector('input');
    const map = body.querySelector('.mn-map');
    let original, last, position = 40;
    const cells = Array.from({ length: 81 }, (_, i) => {
      const button = document.createElement('button');
      button.onclick = () => move(i);
      button.onkeydown = e => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
        const step = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!step) return;
        e.preventDefault();
        if ((step === 1 && i % 9 === 8) || (step === -1 && i % 9 === 0)) return;
        if (!cells[i + step]) return;
        move(i + step);
        cells[position].button.focus({ preventScroll: true });
      };
      map.append(button);
      return { button, dx: i % 9 - 4, dy: Math.floor(i / 9) - 4 };
    });

    function move(i) {
      const { dx, dy, pixels, answer, accuracy } = cells[i];
      cells[position].button.tabIndex = -1;
      cells[position].button.setAttribute('aria-pressed', false);
      position = i;
      cells[i].button.tabIndex = 0;
      cells[i].button.setAttribute('aria-pressed', true);
      bitmap(canvas, pixels);
      body.querySelector('.q-num').textContent = answer;
      body.querySelector('.mn-offset').textContent = '(' + dx + ', ' + dy + ')';
      body.querySelector('.q-say').textContent = pct(accuracy) + ' on MNIST';
    }

    function refresh() {
      cells.forEach(cell => {
        const { dx, dy, button } = cell;
        const shiftedInk = shifted(original, dx, dy);
        cell.pixels = center.checked ? recenter(shiftedInk) : shiftedInk;
        cell.answer = cell.pixels.some(Boolean) ? guess(mnistScores(cell.pixels, data.key)) : '–';
        const n = cell.accuracy = data.grid[dy + 4][dx + 4][Number(center.checked)];
        const mix = n / 10000;
        button.textContent = cell.answer;
        button.style.backgroundColor = 'rgb(' + [245 - 245 * mix, 248 - 177 * mix, 253 - 80 * mix].join(',') + ')';
        button.style.color = mix > 0.59 ? 'white' : '#040915';
        button.tabIndex = -1;
        button.setAttribute('aria-label', '(' + dx + ', ' + dy + ') · ' + cell.answer + ' · ' + pct(n));
      });
      move(position);
    }
    function reset(digit) {
      original = digit < 0 ? new Uint8Array(784) : data.pixels[data.examples[digit]];
      center.checked = false;
      position = 40;
      cells.forEach(({ button }) => button.setAttribute('aria-pressed', false));
      refresh();
    }
    center.onchange = refresh;
    const select = buttons(body.querySelector('.mn-digits'), digits, reset, 2);
    const [clear, home] = body.querySelectorAll('.q-btn');
    clear.onclick = () => select(-1);
    home.onclick = () => move(40);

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
      bitmap(canvas, original);
      body.querySelector('.q-num').textContent = guess(mnistScores(original, data.key));
    }
    canvas.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      if (body.querySelector('.mn-digits [aria-pressed="true"]')) select(-1);
      move(40);
      center.checked = false;
      canvas.setPointerCapture(e.pointerId);
      last = null;
      stroke(e);
    };
    canvas.onpointermove = e => { if (canvas.hasPointerCapture(e.pointerId) && e.isPrimary && last) stroke(e); };
    // Recompute the whole map once the stroke ends, keeping the pen responsive.
    canvas.onlostpointercapture = e => {
      if (!e.isPrimary) return;
      last = null;
      refresh();
    };
  }

  const figures = { 'mn-typos': typos, 'mn-bits': window.mountMnistBits, 'mn-features': features, 'mn-edits': edits, 'mn-draw': drawing };
  const load = url => fetch(url).then(response => {
    if (!response.ok) throw new Error(response.statusText);
    return response.json();
  });
  Promise.all([load(first.dataset.src), load(document.getElementById('mn-draw').dataset.src)]).then(([data, grid]) => {
    data.grid = grid;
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
