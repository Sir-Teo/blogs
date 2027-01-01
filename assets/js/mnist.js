(function () {
  'use strict';

  const first = document.getElementById('mn-typos');
  const pct = n => (n / 100).toFixed(2) + '%';
  const number = n => n.toLocaleString('en-US');
  const guess = scores => scores.indexOf(Math.min(...scores));
  const digits = Array.from({ length: 10 }, (_, i) => i);
  const translate = window.zhT || String;
  const zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => zh ? cn : en;
  const list = a => a.length < 2 ? a.join('') : zh ? a.slice(0, -1).join('、') + ' 和 ' + a.at(-1) : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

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

  // Ink follows the pointer on a 28 × 28 canvas. start() answers the pixels to draw on, moved() runs at
  // every step and done() after the stroke.
  function pen(canvas, start, moved, done) {
    let ink, last;
    function stroke(e) {
      const rect = canvas.getBoundingClientRect();
      const x = 28 * (e.clientX - rect.left) / rect.width;
      const y = 28 * (e.clientY - rect.top) / rect.height;
      if (!last) last = { x, y };
      const dx = x - last.x, dy = y - last.y;
      const steps = Math.max(1, Math.ceil(2 * Math.hypot(dx, dy)));
      for (let step = 1; step <= steps; step++) {
        const cx = last.x + dx * step / steps, cy = last.y + dy * step / steps;
        ink.forEach((v, i) => {
          const r = Math.hypot(i % 28 + 0.5 - cx, Math.floor(i / 28) + 0.5 - cy);
          ink[i] = Math.max(v, Math.min(255, 255 * (1.8 - r)));
        });
      }
      last = { x, y };
      bitmap(canvas, ink);
      moved();
    }
    canvas.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      ink = start();
      canvas.setPointerCapture(e.pointerId);
      last = null;
      stroke(e);
    };
    canvas.onpointermove = e => { if (canvas.hasPointerCapture(e.pointerId) && e.isPrimary && last) stroke(e); };
    canvas.onlostpointercapture = e => {
      if (!e.isPrimary) return;
      last = null;
      if (done) done();
    };
  }

  const PREFIXES = ['+0G', '+GG', '+G0', '0+G'];
  const EDITS = ['Original', 'One typo', 'Two typos', 'Swap + and 0'];

  function typos(body, data) {
    body.innerHTML = `
      <div class="q-tabs"></div>
      <div class="mn-result" aria-live="polite">
        <span class="mn-prefix" data-no-zh></span>
        <div><div class="q-num"></div><div class="q-label"></div></div>
      </div>
      <div class="mn-glyphs" role="group" aria-label="Choose a digit"></div>
      <div class="mn-inspect">
        <div class="mn-example"><canvas width="28" height="28"></canvas><button class="mn-clear" hidden>Clear</button></div>
        <div>
          <p class="q-say"></p>
          <div class="mn-reads" role="status"></div>
          <div class="mn-rate"></div><div class="mn-miss"></div>
        </div>
      </div>`;
    const say = body.querySelector('.mn-inspect .q-say'), clear = body.querySelector('.mn-clear');
    const pad = body.querySelector('.mn-example canvas');
    const keys = PREFIXES.map(p => p + data.key.slice(3));
    let selected = 7, now = 0, mine = null;
    const glyphs = digits.map(d => {
      const button = document.createElement('button');
      button.innerHTML = '<canvas width="400" height="400"></canvas><span></span>';
      const total = data.variants[PREFIXES[0]].confusion[d].reduce((a, b) => a + b);
      const paint = dotGlyph(d, total, button.firstChild);
      button.onclick = () => { selected = d; mine = null; inspect(); };
      body.querySelector('.mn-glyphs').append(button);
      return { button, paint, total };
    });
    const reads = EDITS.map(name => {
      const row = document.createElement('div');
      row.append(document.createElement('span'), document.createElement('strong'));
      row.firstChild.textContent = name;
      body.querySelector('.mn-reads').append(row);
      return row;
    });
    // What each version of the program says about the digit on the pad.
    function read(pixels) {
      const ink = pixels.some(Boolean), values = ink && mnistFeatures(pixels).features;
      const answers = keys.map(key => ink ? guess(mnistTotals(values, key)) : '–');
      reads.forEach((row, i) => {
        row.lastChild.textContent = answers[i];
        row.classList.toggle('mn-now', i === now);
        row.lastChild.classList.toggle('mn-changed', answers[i] !== (mine ? answers[0] : selected));
      });
    }
    function inspect() {
      glyphs.forEach(({ button }, d) => button.setAttribute('aria-pressed', !mine && d === selected));
      clear.hidden = !mine;
      const rate = body.querySelector('.mn-rate'), miss = body.querySelector('.mn-miss');
      rate.hidden = miss.hidden = !!mine;
      if (mine) {
        say.textContent = L('Your own digit, moved to the middle first.', '你写的数字，先挪到正中再认。');
        pad.setAttribute('aria-label', L('Your own digit', '你写的数字'));
        bitmap(pad, mine);
        return read(recenter(mine));
      }
      const row = data.variants[PREFIXES[now]].confusion[selected];
      const other = row.map((n, i) => i === selected ? -1 : n);
      const mistake = other.indexOf(Math.max(...other));
      const pixels = data.pixels[data.examples[selected]];
      say.textContent = L(`A ${selected} from the test. Draw over it.`, `测试集里的一个 ${selected}。可以在上面写。`);
      bitmap(pad, pixels);
      pad.setAttribute('aria-label', 'Handwritten ' + selected);
      read(pixels);
      rate.textContent = number(row[selected]) + ' of ' + number(glyphs[selected].total) + ' correct';
      miss.textContent = number(row[mistake]) + ' mistaken for ' + mistake;
    }
    pen(pad, () => {
      if (!mine) { mine = new Uint8Array(784); inspect(); }
      return mine;
    }, () => read(recenter(mine)));
    clear.onclick = () => { mine = new Uint8Array(784); inspect(); };
    const select = buttons(body.querySelector('.q-tabs'), EDITS, i => {
      now = i;
      const prefix = PREFIXES[i];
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
    return o => {
      if (o.digit !== undefined) { selected = o.digit; mine = null; }
      select(o.edit);
    };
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
    let shown;
    const select = buttons(body.querySelector('.mn-digits'), digits, digit => {
      shown = digit;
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
    // A link can go to the next digit and point at some of the six rows.
    return o => {
      if (o.next) select((shown + 1) % 10);
      views.forEach(({ row }, j) => row.classList.toggle('mn-point', !!o.rows && o.rows.includes(j + 1)));
    };
  }

  // The ten totals of one digit as ten lanes. The lowest total is the answer.
  function race(body, data) {
    body.innerHTML = `
      <div class="q-tabs mn-digits" role="group" aria-label="Choose a digit"></div>
      <div class="q-tabs mn-which"></div>
      <p class="q-say" role="status"></p>
      <div class="mn-lanes" aria-hidden="true"></div>
      <div class="mn-ends q-label" aria-hidden="true"><span>${L('← lowest wins', '← 最低的胜出')}</span><span>${L('higher total', '总分更高')}</span></div>`;
    const lanes = digits.map(d => {
      const lane = document.createElement('div');
      lane.innerHTML = `<b>${d}</b><i><u></u><s></s></i>`;
      body.querySelector('.mn-lanes').append(lane);
      return lane;
    });
    const say = body.querySelector('.q-say');
    let digit = 7, edit = 0;
    function show() {
      const { features } = mnistFeatures(data.pixels[data.examples[digit]]);
      const totals = PREFIXES.slice(0, 3).map(p => mnistTotals(features, p + data.key.slice(3)));
      const all = totals.flat(), low = Math.min(...all), high = Math.max(...all);
      const at = v => 2 + 96 * (v - low) / (high - low) + '%';
      const was = totals[0], is = totals[edit], first = guess(was), best = guess(is);
      lanes.forEach((lane, d) => {
        const [start, end] = [at(was[d]), at(is[d])];
        lane.style.setProperty('--was', start);
        lane.style.setProperty('--is', end);
        lane.className = d !== best ? '' : d === digit ? 'mn-wins' : 'mn-wins mn-wrong';
      });
      const down = digits.filter(d => is[d] < was[d] - 1e-6);
      const b = `<b>${best}</b>`;
      say.innerHTML = edit === 0
        ? L(`${b} has the lowest total, so the program says ${best}.`, `${b} 的总分最低，所以程序说是 ${best}。`)
        : edit === 2
          ? L(`All ten totals are back where they started. ${b} has the lowest again.`, `十个总分都回到了原处，最低的又是 ${b}。`)
          : L(`The typo lowers the totals of ${list(down)} and raises the others. `, `这一改，${list(down)} 的总分降了，其余的升了。`)
            + (best === first ? L(`${b} is still the lowest.`, `最低的还是 ${b}。`) : L(`Now ${b} is the lowest.`, `现在最低的成了 ${b}。`));
    }
    const pick = buttons(body.querySelector('.mn-digits'), digits, d => { digit = d; show(); }, 7);
    const choose = buttons(body.querySelector('.mn-which'), EDITS.slice(0, 3), i => { edit = i; show(); }, 0);
    return o => {
      if (o.digit !== undefined) pick(o.digit);
      if (o.edit !== undefined) choose(o.edit);
    };
  }

  function edits(body, data) {
    const BASE = data.variants[PREFIXES[0]].correct, symbol = c => c === ' ' ? '␣' : c;
    // White is as good as the original. The deeper the orange, the more digits are lost.
    const loss = (n, most) => {
      const t = 0.75 * Math.min(1, Math.max(0, (BASE - n) / most));
      return 'rgb(' + [194, 80, 10].map(c => Math.round(255 - (255 - c) * t)).join(',') + ')';
    };
    body.innerHTML = `
      <div class="mn-counts"><span class="q-num"></span><p class="q-say" role="status"></p></div>
      <p class="q-label">${L('1. Pick one of the program’s 57 characters', '1. 在 57 个字符里选一个')}</p>
      <div class="mn-code" role="group" aria-label="${L('The 57 characters. Arrow keys move. Any other key types over the chosen one.', '57 个字符。方向键移动，按其他键就替换选中的字符')}" data-no-zh></div>
      <p class="q-label">${L('2. Type over it', '2. 换成别的')}<span class="only-hover">${L(', here or on your keyboard', '，点这里或直接敲键盘')}</span></p>
      <div class="mn-keys" role="group" aria-label="${L('Replacements', '可以换成的字符')}" data-no-zh></div>
      <div class="q-bar"><button class="q-btn">${L('Make a random typo', '随便敲错一个')}</button></div>
      <canvas class="mn-plot" role="img" aria-label="Test accuracy by character position"></canvas>`;
    const say = body.querySelector('.q-say'), plot = body.querySelector('canvas');
    const left = 44, right = 12;
    let pos = 0, key = 0, base;

    const code = [...data.key].map((c, i) => {
      const button = document.createElement('button');
      const column = data.edits[i].filter((_, j) => data.alphabet[j] !== c).map(([n]) => n).sort((a, b) => a - b);
      button.style.setProperty('--loss', loss((column[45] + column[46]) / 2, 4800));
      button.onclick = () => { choose(i); button.focus({ preventScroll: true }); }; // Safari does not focus on a click
      body.querySelector('.mn-code').append(button);
      return button;
    });
    const keys = [...data.alphabet].map((c, j) => {
      const button = document.createElement('button');
      button.textContent = symbol(c);
      button.onclick = () => { key = j; draw(); };
      body.querySelector('.mn-keys').append(button);
      return button;
    });

    function sentence() {
      const [correct, changed, mode, frequency] = data.edits[pos][key], off = correct - BASE, n = number(Math.abs(off));
      const from = symbol(data.key[pos]), to = symbol(data.alphabet[key]);
      const change = document.createElement('b');
      change.textContent = from + ' → ' + to;
      const rest = L(
        ` at position ${pos + 1}. ${number(correct)} right, ${off > 0 ? n + ' more than' : off < 0 ? n + ' fewer than' : 'the same as'} the original. ${number(changed)} guesses changed. Its most common answer is ${mode}, on ${number(frequency)} images.`,
        `，第 ${pos + 1} 位。认对 ${number(correct)} 张，${off > 0 ? '比原版多 ' + n + ' 张' : off < 0 ? '比原版少 ' + n + ' 张' : '和原版一样多'}。${number(changed)} 个预测变了。它最常答 ${mode}，共 ${number(frequency)} 张。`);
      say.replaceChildren(change, rest);
      body.querySelector('.q-num').textContent = pct(correct);
    }

    // Where a run sits on the chart. A fixed shift to the side separates overlapping edits in one column.
    const step = () => (plot.clientWidth - left - right) / 57;
    const x = k => left + (k + 0.5) * step();
    const y = n => 15 + (1 - n / 10000) * (plot.clientHeight - 62);
    const spot = (k, m) => x(k + (step() >= 8 ? ((m * 37 % 93) / 93 - 0.5) * 0.55 : 0));
    const dot = (ctx, cx, cy, r, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    };
    function column(ctx, k, color) {
      data.edits[k].forEach(([n], m) => {
        if (data.key[k] !== data.alphabet[m]) dot(ctx, spot(k, m), y(n), step() >= 8 ? 1.85 : 1.3, color);
      });
    }
    // The axes and all 5,244 dots stay the same, so they are drawn once for each size.
    function backdrop(ratio) {
      const width = plot.clientWidth, height = plot.clientHeight;
      base = document.createElement('canvas');
      base.width = width * ratio;
      base.height = height * ratio;
      base.size = [width, height].join();
      const ctx = base.getContext('2d');
      ctx.scale(ratio, ratio);
      ctx.font = '12px ' + getComputedStyle(body).fontFamily;
      ctx.textAlign = 'right';
      for (const n of [0, 2500, 5000, 7500, 10000]) {
        ctx.fillStyle = '#eeece9';
        ctx.fillRect(left, y(n), width - left - right, 1);
        ctx.fillStyle = '#5f5c59';
        ctx.fillText(n / 100 + '%', left - 7, y(n) + 4);
      }
      ctx.textAlign = 'center';
      for (const p of [1, 10, 20, 30, 40, 50, 57]) ctx.fillText(p, x(p - 1), height - 4);
      data.edits.forEach((_, k) => column(ctx, k, '#0155bf55'));
    }

    function draw() {
      sentence();
      const c = data.key[pos];
      code.forEach((button, k) => {
        button.textContent = symbol(k === pos ? data.alphabet[key] : data.key[k]);
        button.tabIndex = k === pos ? 0 : -1;
        button.setAttribute('aria-pressed', k === pos);
        button.setAttribute('aria-label', L(`Position ${k + 1}: ${data.key[k] === ' ' ? 'space' : data.key[k]}`, `第 ${k + 1} 位：${data.key[k] === ' ' ? '空格' : data.key[k]}`));
      });
      keys.forEach((button, j) => {
        const [n] = data.edits[pos][j], same = data.alphabet[j] === c;
        button.disabled = same;
        button.className = !same && n > BASE ? 'mn-better' : '';
        button.style.setProperty('--loss', same || n > BASE ? '' : loss(n, BASE - 1772));
        button.setAttribute('aria-pressed', j === key);
        button.setAttribute('aria-label', (data.alphabet[j] === ' ' ? L('space', '空格') : data.alphabet[j]) + ' · ' + pct(n));
      });
      const width = plot.clientWidth, height = plot.clientHeight;
      if (!width || !height) return;
      const ratio = Math.max(2, window.devicePixelRatio || 1);
      if (!base || base.size !== [width, height].join()) backdrop(ratio);
      if (plot.width !== base.width) plot.width = base.width;
      if (plot.height !== base.height) plot.height = base.height;
      const ctx = plot.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, plot.width, plot.height);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const wide = step(), correct = data.edits[pos][key][0];
      ctx.fillStyle = '#e8f1ff';
      ctx.fillRect(x(pos) - wide / 2, y(10000), wide, y(0) - y(10000));
      ctx.drawImage(base, 0, 0, width, height);
      column(ctx, pos, '#0155bf');
      ctx.textAlign = 'center';
      ctx.font = '14px ' + getComputedStyle(body).getPropertyValue('--font-mono');
      // At narrow widths, show just the selected letter along the axis.
      [...data.key].forEach((letter, k) => {
        if (wide >= 10 || k === pos) {
          ctx.fillStyle = k === pos ? '#c2500a' : '#5f5c59';
          ctx.fillText(symbol(letter), x(k), height - 25);
        }
      });
      const cx = spot(pos, key);
      dot(ctx, cx, y(correct), 6, 'white');
      dot(ctx, cx, y(correct), 4.5, '#c2500a');
      const lx = cx + (pos < 29 ? 35 : -35);
      ctx.fillStyle = '#fff';
      ctx.fillRect(lx - 24, y(correct) - 10, 48, 20);
      ctx.fillStyle = '#a8450a';
      ctx.fillText(symbol(c) + ' → ' + symbol(data.alphabet[key]), lx, y(correct) + 5);
    }

    // Show one edit, or the worst one at a position.
    function choose(i, char) {
      pos = i;
      key = char ? data.alphabet.indexOf(char) : -1;
      if (key < 0) data.edits[i].forEach(([n], j) => {
        if (data.alphabet[j] !== data.key[i] && (key < 0 || n < data.edits[i][key][0])) key = j;
      });
      draw();
    }

    const typing = e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const onKeys = e.currentTarget !== code[0].parentNode;
      if (onKeys && (e.key === ' ' || e.key.length > 1)) return;
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      // Up and down move by one row, wherever the rows happen to break.
      const row = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      let to = pos;
      if (d) to = pos + d;
      else if (row) {
        const top = code.findIndex((b, k) => k && b.offsetTop > code[0].offsetTop);
        to = pos + row * (top < 1 ? 57 : top);
      } else if ([...e.key].length === 1) {
        e.preventDefault();
        e.stopPropagation(); // "/" would open the search
        if (e.key === data.key[pos]) say.textContent = L('That is the character already there. Try another.', '这里本来就是这个字符，换一个试试。');
        else if (data.alphabet.includes(e.key)) choose(pos, e.key);
        else say.textContent = L('I left that one out: it would need an escape, or it isn’t plain ASCII.', '这个字符我没试：它要转义，或者不是普通的 ASCII 字符。');
        return;
      } else return;
      e.preventDefault();
      if (!code[to]) return;
      choose(to);
      code[to].focus({ preventScroll: true });
    };
    code[0].parentNode.onkeydown = keys[0].parentNode.onkeydown = typing;
    code[0].parentNode.onkeyup = e => { if (e.key === ' ') e.preventDefault(); };
    body.querySelector('.q-btn').onclick = () => {
      const i = Math.floor(Math.random() * 57), others = [...data.alphabet].filter(c => c !== data.key[i]);
      choose(i, others[Math.floor(Math.random() * others.length)]);
    };
    // The run nearest to the finger or the pointer.
    function near(e) {
      const rect = plot.getBoundingClientRect(), px = e.clientX - rect.left, py = e.clientY - rect.top;
      let best = 1600, found;
      data.edits.forEach((runs, k) => {
        if (Math.abs(x(k) - px) > 40) return;
        runs.forEach(([n], m) => {
          const d = (spot(k, m) - px) ** 2 + (y(n) - py) ** 2;
          if (d < best && data.alphabet[m] !== data.key[k]) { best = d; found = [k, m]; }
        });
      });
      const k = Math.floor((px - left) / step());
      if (found) { [pos, key] = found; draw(); } else if (k >= 0 && k < 57) choose(k);
    }
    plot.onclick = near;
    plot.onpointermove = e => { if (e.buttons) near(e); };
    choose(0);
    new ResizeObserver(draw).observe(plot);
    return o => choose(o.position - 1, o.to);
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
    let original, position = 40;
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

    const where = (dx, dy) => [
      dy && (zh ? `往${dy < 0 ? '上' : '下'} ${Math.abs(dy)} 格` : `${Math.abs(dy)} ${dy < 0 ? 'up' : 'down'}`),
      dx && (zh ? `往${dx < 0 ? '左' : '右'} ${Math.abs(dx)} 格` : `${Math.abs(dx)} ${dx < 0 ? 'left' : 'right'}`)
    ].filter(Boolean).join(L(', ', '，')) || L('In place', '原位');
    function move(i) {
      const { dx, dy, pixels, answer, accuracy } = cells[i];
      cells[position].button.tabIndex = -1;
      cells[position].button.setAttribute('aria-pressed', false);
      position = i;
      cells[i].button.tabIndex = 0;
      cells[i].button.setAttribute('aria-pressed', true);
      bitmap(canvas, pixels);
      body.querySelector('.q-num').textContent = answer;
      body.querySelector('.mn-offset').textContent = where(dx, dy);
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
        button.setAttribute('aria-label', where(dx, dy) + ' · ' + cell.answer + ' · ' + pct(n));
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

    // The map is worked out again once a stroke ends, which keeps the pen quick.
    pen(canvas, () => {
      if (body.querySelector('.mn-digits [aria-pressed="true"]')) select(-1);
      move(40);
      center.checked = false;
      return original;
    }, () => {
      body.querySelector('.q-num').textContent = guess(mnistScores(original, data.key));
    }, refresh);
    return o => {
      if (o.digit !== undefined) select(o.digit);
      center.checked = !!o.center;
      refresh();
      move(40 + 9 * o.at[1] + o.at[0]);
    };
  }

  // ---- Building, and the links in the text -----------------------------------
  const ready = {}, waiting = {}; // waiting: asked for before the figure was there
  function mount(id, build, data) {
    const fig = document.getElementById(id);
    ready[id] = build(fig.querySelector('.mn-body'), data);
    fig.classList.add('ready');
    if (waiting[id]) ready[id](waiting[id]);
  }
  document.addEventListener('click', e => {
    const link = e.target.closest('a.act[data-go]');
    if (!link) return;
    const id = link.getAttribute('href').slice(1), what = JSON.parse(link.dataset.go);
    if (ready[id]) ready[id](what); else waiting[id] = what;
  });

  const load = url => fetch(url).then(response => {
    if (!response.ok) throw new Error(response.statusText);
    return response.json();
  });
  const failed = ids => error => {
    console.error(error);
    ids.map(id => document.getElementById(id)).filter(fig => !fig.classList.contains('ready')).forEach(figureFailed);
  };
  mount('mn-bits', window.mountMnistBits);
  const main = load(first.dataset.src).then(data => {
    for (const id of Object.keys(data.pixels)) {
      data.pixels[id] = Uint8Array.from(atob(data.pixels[id]), c => c.charCodeAt(0));
    }
    return data;
  });
  const four = { 'mn-typos': typos, 'mn-features': features, 'mn-race': race, 'mn-edits': edits };
  main.then(data => Object.entries(four).forEach(([id, build]) => mount(id, build, data))).catch(failed(Object.keys(four)));
  Promise.all([main, load(document.getElementById('mn-draw').dataset.src)])
    .then(([data, grid]) => mount('mn-draw', drawing, { ...data, grid })).catch(failed(['mn-draw']));
})();
