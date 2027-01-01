(function () {
  'use strict';

  // 71^20 fits in 128 bits. Number the places from the right, starting at 0.
  const place = i => 4 * (127 - i);
  const marks = Array.from({ length: 128 }, (_, i) =>
    `M${place(i)} 31v-${i % 8 === 0 ? 8 : 4}h3V31Z`).join('');

  function row(letter, byte) {
    return `<div class="mn-bit-row">
      <div class="mn-bit-heading"><span>‘${letter}’ → ${byte}<sup></sup></span><span class="mn-weight"></span></div>
      <svg aria-hidden="true" viewBox="0 0 511 36" preserveAspectRatio="none">
        <path fill="var(--line)" d="${marks}"/>
        <path class="mn-lost" fill="#a5a29e"/>
        <path class="mn-kept" fill="currentColor"/>
        <path d="M255.5 0V36" stroke="var(--ink)" vector-effect="non-scaling-stroke"/>
      </svg>
    </div>`;
  }

  function draw(row, bits, offset) {
    let lost = '', kept = '';
    for (let i = 0; i < bits.length; i++) {
      if (bits[bits.length - 1 - i] !== '1') continue;
      const x = place(i + offset);
      const bar = `M${x} 4v27h3V4Z`;
      if (x < 255) lost += bar;
      else kept += bar;
    }
    row.querySelector('.mn-lost').setAttribute('d', lost);
    row.querySelector('.mn-kept').setAttribute('d', kept);
  }

  window.mountMnistBits = function (body) {
    body.innerHTML = `
      <label class="q-slide"><span>Power</span>
        <input type="range" min="11" max="20" value="15" step="1"><b></b>
      </label>
      <div class="mn-bit-guide q-label"><span>Discarded</span><span>64 bits kept</span></div>
      <div class="mn-bit-rows">
        ${row('0', 48)}${row('G', 71)}
      </div>
      <p class="q-say" role="status"></p>`;
    const power = body.querySelector('input');
    const rows = body.querySelectorAll('.mn-bit-row');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const say = body.querySelector('.q-say');
    const zh = /^zh/.test(document.documentElement.lang);
    let frame, previous = 15;

    function update() {
      cancelAnimationFrame(frame);
      const n = power.valueAsNumber;
      body.querySelector('b').textContent = n;
      const values = [48n ** BigInt(n), 71n ** BigInt(n)];
      rows.forEach((r, j) => {
        r.querySelector('sup').textContent = n;
        r.querySelector('.mn-weight').textContent = BigInt.asIntN(64, values[j]).toLocaleString('en-US');
      });
      draw(rows[1], values[1].toString(2), 0);
      const d = n - 11, gone = n > 15;
      say.textContent = zh
        ? `给数字 ${d} 打分用 ${n} 次方。` + (gone ? '‘0’ 的 1 全被丢掉了，权重是零。' : n > 11 ? '‘0’ 的 1 已经丢了一部分。' : '‘0’ 的 1 都还在。')
        : `Power ${n} scores the digit ${d}. ` + (gone ? 'Every 1 of ‘0’ is gone, so it weighs zero.' : n > 11 ? '‘0’ has lost some of its 1s.' : '‘0’ still has all its 1s.');

      // 48^n = 3^n shifted left by 4n places. Slide the odd part to its new position.
      const bits = (3n ** BigInt(n)).toString(2);
      const from = previous;
      previous = n;
      if (from === n || reduced.matches) return draw(rows[0], bits, 4 * n);
      const start = performance.now();
      function tick(now) {
        const t = Math.min(1, Math.max(0, (now - start) / 320));
        draw(rows[0], bits, 4 * (from + (n - from) * t));
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    power.addEventListener('input', update);
    update();
    // A link may name the power to start from, so that the step can be seen.
    return ({ from, power: n }) => {
      if (from) previous = from;
      power.value = n;
      update();
    };
  };
})();
