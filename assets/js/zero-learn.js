/* Chapter 2, learning. The first figure is the cost of one row with one free score. The third trains the whole table in the
   browser with the steps of learn.py, using the shortcut that the second one ends on: chance minus what happened. */
(function () {
  'use strict';
  const K = window.QuietKit, Z = window.ZeroKit, { L, el, button, bar, tabs, clamp, r1, num, word, line, dot, path, picture, handle, speaker, BLUE, RED, INK, GREY, LINE, HAIR } = K, { pct } = Z;
  const sign = (x, d = 2) => (x >= 0 ? '+' : '') + num(x, d);

  const make = {
    // One dial: how likely is u after q? The other 81 symbols stay at a score of 0.
    'z2-slope'(body) {
      const cost = s => (253 * Math.log(Math.exp(s) + 81) - 241 * s) / 253 / Math.LN2, slope = s => (Math.exp(s) / (Math.exp(s) + 81) - 241 / 253) / Math.LN2, lo = -2, hi = 20;
      let s = 0, size = 3, past = []; const voice = speaker();
      const pic = picture(L('Cost against the score of u', '代价随 u 的分数变化'), w => {
        const l = 30, r = 12, top = 14, h = 230, x = v => l + (v - lo) / (hi - lo) * (w - l - r), y = v => top + (8.6 - v) / 8.6 * h; let m = '', d = '';
        for (let v = 0; v <= 8; v += 2) m += line(l, y(v), w - r, y(v), v ? HAIR : LINE) + word(v, l - 12, y(v) + 4); for (let v = 0; v <= 20; v += 5) m += word(v, x(v), top + h + 20);
        for (let v = lo; v <= hi; v += .2) d += `${d ? 'L' : 'M'}${r1(x(v))} ${r1(y(cost(v)))}`; m += path(d, GREY, 2);
        past.forEach((v, i) => { m += dot(x(v), y(cost(v)), 3, '#9dbde6'); });
        const g = slope(s), reach = 58 / Math.hypot((w - l - r) / (hi - lo), g * h / 8.6); m += line(x(s - reach), y(cost(s) - g * reach), x(s + reach), y(cost(s) + g * reach), BLUE, 2) + dot(x(s), y(cost(s)), 7, BLUE);
        m += word(L('score of u after q', 'q 后面 u 的分数'), (l + w - r) / 2, top + h + 40) + word(L('questions per letter', '每个字母的问题数'), w - r, top + 4, '', 'end');
        grip.put(x(s), y(cost(s))); pic.back = a => lo + (a - l) / (w - l - r) * (hi - lo); return [top + h + 46, m];
      });
      const grip = handle(pic, L('Score', '分数'), [lo, hi], a => { past = []; set(pic.back(a)); }, k => { past = []; set(s + k * .25); });
      const set = v => { s = clamp(v, lo, hi); show(); }, tab = tabs(L('Size of a step', '每步的大小'), [[.5, L('Small steps', '小步')], [3, L('Medium', '中步')], [12, L('Large', '大步')]], k => { size = k; again(); });
      const again = () => { past = []; pic.stop(); set(0); };
      function show() { tab.set(size); pic.kick(); const g = slope(s), p = Math.exp(s) / (Math.exp(s) + 81); grip.now(num(s, 1), L(`score ${num(s, 1)}, cost ${num(cost(s))}`, `分数 ${num(s, 1)}，代价 ${num(cost(s))}`));
        voice.set(L(`The score is ${num(s, 1)}, so u gets ${pct(p)} and the cost is ${num(cost(s))}. ${Math.abs(g) < .005 ? 'The slope is almost flat. We’re there.' : `The slope is ${sign(g)}, so the next step goes ${g < 0 ? 'right' : 'left'}.`}`, `分数是 ${num(s, 1)}，u 得到 ${pct(p)}，代价是 ${num(cost(s))}。${Math.abs(g) < .005 ? '坡度几乎是平的，到了。' : `坡度是 ${sign(g)}，下一步往${g < 0 ? '右' : '左'}走。`}`)); }
      function step() { const from = s, to = clamp(s - size * slope(s), lo, hi); past.push(from); s = to; show(); pic.move(300, t => { s = K.mix(from, to, K.ease(t)); }, () => { s = to; show(); }); }
      body.append(pic.host, bar(button(L('Take a step', '走一步'), step, 'q-go'), tab, button(L('Start again', '重新开始'), again)), voice.say, voice.heard); set(0);
      return o => { if (o.size) size = o.size; again(); if (o.steps) { let n = o.steps; const go = () => { if (n-- > 0) { step(); setTimeout(go, K.still.matches ? 0 : 420); } }; go(); } };
    },

    // Forwards for the numbers, backwards for the slopes.
    'z2-graph'(body) {
      let u = 1, i = 2, at = 0; const LAST = 9, voice = speaker();
      const numbers = () => { const a = Math.exp(u), b = Math.exp(i), s = a + b, l = Math.log(s); return { a, b, s, l, c: l - u }; };
      const pic = picture(L('The calculation as a chain of numbers', '把计算画成一串数字'), w => {
        const v = numbers(), small = w < 560, R = small ? 21 : 26, top = 60, gap = small ? 96 : 104, x = k => R + 8 + k * (w - 2 * R - 16) / 4, yu = top + 20, yi = yu + gap, ym = (yu + yi) / 2; let m = '';
        const n = { u: [x(0), yu, u, 'u', 0], i: [x(0), yi, i, 'i', 0], a: [x(1), yu, v.a, L('e to the u', 'e 的 u 次方'), 1], b: [x(1), yi, v.b, L('e to the i', 'e 的 i 次方'), 1], s: [x(2), ym, v.s, L('sum', '和'), 2], l: [x(3), ym, v.l, 'log', 3], c: [x(4), ym, v.c, L('cost', '代价'), 4] };
        const du = [1 / v.s * v.a, -1], slopes = { c: [1, 5], l: [1, 6], s: [1 / v.s, 7], a: [1 / v.s, 8], b: [1 / v.s, 8], i: [v.b / v.s, 9], u: [at >= 9 ? du[0] + du[1] : -1, 6] };
        const edge = (p, q, go, back) => { const [x1, y1] = n[p], [x2, y2] = n[q], d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, hot = at === go || at === back; m += line(x1 + ux * (R + 2), y1 + uy * (R + 2), x2 - ux * (R + 2), y2 - uy * (R + 2), at === go ? INK : at === back ? BLUE : at >= go ? GREY : LINE, hot ? 2 : 1); };
        edge('u', 'a', 1, 9); edge('i', 'b', 1, 9); edge('a', 's', 2, 8); edge('b', 's', 2, 8); edge('s', 'l', 3, 7); edge('l', 'c', 4, 6);
        m += path(`M${r1(x(0) + R * .7)} ${r1(yu - R * .75)}C${r1(x(1))} ${top - 50} ${r1(x(2.9))} ${top - 50} ${r1(x(4) - R * .75)} ${r1(ym - R * .8)}`, at === 4 ? INK : at === 6 ? BLUE : at > 4 ? GREY : LINE, at === 4 || at === 6 ? 2 : 1) + word('−', x(4) - R - 8, ym - R + 10, 'k') + word('+', x(2) - R - 8, ym - 8, 'k');
        for (const k in n) { const [a, b, val, name, from] = n[k], on = at >= from; m += dot(a, b, R, on ? '#fff' : '#f7f6f4', on ? INK : LINE, at === from && at ? 2 : 1) + word(on ? num(val, Math.abs(val) >= 10 ? 1 : 2) : '', a, b + 4, 'k') + word(name, a, b - R - 7); const s = slopes[k]; if (at >= s[1]) m += word(sign(s[0], 2), a, b + R + 16, 'one'); }
        return [yi + R + 24, m];
      });
      const A = K.range(L('Score of u', 'u 的分数'), -20, 40, v => num(v / 10, 1), v => { u = v / 10; show(); }), B = K.range(L('Score of i', 'i 的分数'), -20, 40, v => num(v / 10, 1), v => { i = v / 10; show(); });
      const next = button('', () => { at = at >= LAST ? 0 : at + 1; show(); }, 'q-go'), back = button(L('Back', '上一步'), () => { at = Math.max(0, at - 1); show(); });
      function show() {
        A.set(Math.round(u * 10)); B.set(Math.round(i * 10)); const v = numbers(), p = v.a / v.s; back.disabled = !at; next.textContent = at >= LAST ? L('Start again', '重新开始') : L('Next', '下一步'); pic.kick();
        voice.set([L('Two scores. The letter that really came next was u.', '两个分数。真正出现的字母是 u。'),
          L('Raise e to each score. That makes everything positive, and one more point means 2.7 times as much.', '算出 e 的各个分数次方。这样全是正数，分数每加 1，结果就变成 2.7 倍。'),
          L(`Add them up. The chance of u is ${num(v.a)} out of ${num(v.s)}, or ${pct(p)}.`, `加起来。u 的机会是 ${num(v.s)} 里的 ${num(v.a)}，也就是 ${pct(p)}。`),
          L('Take the log of the sum.', '对和取对数。'), L(`Take away the score of u. That’s the cost: ${num(v.c)}. It would be 0 if u were certain.`, `减去 u 的分数，就是代价：${num(v.c)}。如果 u 是必然的，它会是 0。`),
          L('Now go back. If the cost goes up by a little, the cost goes up by that much. So its slope is 1.', '现在往回走。代价增加一点点，代价就增加那么多，所以它自己的坡度是 1。'),
          L('The cost is the log minus u. The log passes on +1, and u gets −1. We aren’t done with u yet.', '代价等于对数减 u。对数得到 +1，u 得到 −1。u 还没算完。'),
          L(`When a sum of ${num(v.s)} grows by a little, its log grows ${num(1 / v.s)} times as much.`, `和是 ${num(v.s)}，它增加一点点，对数只增加 ${num(1 / v.s)} 倍。`),
          L('Each part of the sum moves the sum one for one, so both get the same slope.', '和里的每一项增加多少，和就增加多少，所以两项的坡度相同。'),
          L(`e to the u moves ${num(v.a)} times as fast as u. That adds ${sign(p)} to the −1 from before: ${sign(p - 1)}. And i gets ${sign(1 - p)}.`, `e 的 u 次方变化的速度是 u 的 ${num(v.a)} 倍，于是在之前的 −1 上再加 ${sign(p)}，得 ${sign(p - 1)}。i 得到 ${sign(1 - p)}。`)][at]);
      }
      body.append(pic.host, bar(next, back, A, B), voice.say, voice.heard); show();
      return o => { if (o.at !== undefined) at = o.at; if (o.u !== undefined) u = o.u; if (o.i !== undefined) i = o.i; show(); };
    },

    // The whole table, from nothing.
    'z2-train'(body, d) {
      const V = d.symbols.length, number = new Map(d.symbols.map((c, k) => [c, k])), all = [' ', ...'abcdefghijklmnopqrstuvwxyz'].map(c => number.get(c)), N = all.length, STEPS = 2000, SIZE = 256;
      const list = ls => { const out = []; for (const l of ls) { const s = '\n' + l + '\n'; for (let k = 1; k < s.length; k++) out.push(number.get(s[k - 1]) * V + number.get(s[k])); } return out; }, train = list(d.train), test = new Float64Array(V * V), truth = new Float64Array(V * V); let tests = 0;
      for (const k of list(d.test)) { test[k]++; tests++; } for (const k of train) truth[k]++; for (let a = 0; a < V; a++) { let s = 0; for (let b = 0; b < V; b++) s += truth[a * V + b]; for (let b = 0; b < V; b++) truth[a * V + b] /= s || 1; }
      let score, step, curve, rate = 60, rand, timer = 0; const grad = new Float64Array(V * V), p = new Float64Array(V), voice = speaker();
      const reset = () => { cancelAnimationFrame(timer); timer = 0; score = new Float64Array(V * V); step = 0; rand = Z.dice(5); curve = [[0, exam()]]; };
      const row = a => { let s = 0; for (let b = 0; b < V; b++) s += p[b] = Math.exp(score[a * V + b]); for (let b = 0; b < V; b++) p[b] /= s; return p; };
      function exam() { let c = 0; for (let a = 0; a < V; a++) { row(a); for (let b = 0; b < V; b++) { const n = test[a * V + b]; if (n) c -= n * Math.log2(p[b] + 1e-300); } } return c / tests; }
      function once() {
        grad.fill(0); const by = new Map(); for (let k = 0; k < SIZE; k++) { const t = train[Math.floor(rand() * train.length)], a = Math.floor(t / V); by.set(a, (by.get(a) || 0) + 1); grad[t]--; }
        const go = rate * (1 - step / STEPS) / SIZE / Math.LN2; for (const [a, n] of by) { row(a); for (let b = 0; b < V; b++) score[a * V + b] -= go * (grad[a * V + b] + n * p[b]); } step++;
      }
      const maps = el('div', { class: 'z2-maps' }), draw = [L('What it has learned', '它学到的'), L('What counting gave', '数出来的')].map(name => { const c = el('canvas', { role: 'img', 'aria-label': name }); maps.append(el('div', {}, el('p', { class: 'q-label' }, name), c)); return c; });
      function map(c, of) { const w = c.clientWidth, D = Math.min(3, devicePixelRatio || 1); if (!w) return; c.width = c.height = Math.round(w * D); const g = c.getContext('2d'), s = c.width / N; g.fillStyle = BLUE; all.forEach((a, y) => { const r = of(a); all.forEach((b, x) => { g.globalAlpha = Math.sqrt(r[b]); const x0 = Math.round(x * s), y0 = Math.round(y * s); g.fillRect(x0, y0, Math.round((x + 1) * s) - x0 - 1, Math.round((y + 1) * s) - y0 - 1); }); }); }
      const pic = picture(L('Questions per letter during training', '训练过程中每个字母的问题数'), w => {
        const l = 30, r = w < 560 ? 18 : 90, top = 10, h = 130, x = k => l + k / STEPS * (w - l - r), y = v => top + (7 - clamp(v, 3, 7)) / 4 * h; let m = '';
        for (let v = 3; v <= 7; v++) m += line(l, y(v), w - r, y(v), v === 3 ? LINE : HAIR) + word(v, l - 12, y(v) + 4); for (let k = 0; k <= STEPS; k += 500) m += word(k, x(k), top + h + 20);
        m += line(l, y(3.62), w - r, y(3.62), INK, 1, 'stroke-dasharray="4 4"') + (w < 560 ? word(L('counting, 3.62', '计数 3.62'), w - r, y(3.62) - 7, 'k halo', 'end') : word(L('counting, 3.62', '计数 3.62'), w - r + 8, y(3.62) + 4, 'k', 'start')) + word(L('steps', '步'), (l + w - r) / 2, top + h + 36);
        if (curve.length > 1) m += path(curve.map(([k, v], j) => `${j ? 'L' : 'M'}${r1(x(k))} ${r1(y(v))}`).join(''), BLUE, 2); const e = curve[curve.length - 1]; return [top + h + 42, m + dot(x(e[0]), y(e[1]), 4, BLUE)];
      });
      const tab = tabs(L('Size of a step', '每步的大小'), [[6, L('Small steps', '小步')], [60, L('Medium', '中步')], [400, L('Large', '大步')]], k => { rate = k; run(); }), go = button('', () => { if (timer) { cancelAnimationFrame(timer); timer = 0; paint(); } else { if (step >= STEPS) reset(); frame(); } }, 'q-go');
      const run = () => { reset(); frame(); };
      function frame() { for (let k = 0; k < (K.still.matches ? STEPS : 20) && step < STEPS; k++) once(); curve.push([step, exam()]); timer = step < STEPS ? requestAnimationFrame(frame) : 0; paint(); }
      function paint() {
        tab.set(rate); go.textContent = timer ? L('Stop', '停') : step >= STEPS ? L('Train again', '再训练一次') : step ? L('Go on', '继续') : L('Train', '训练'); map(draw[0], a => Array.from(row(a))); pic.kick(); const c = curve[curve.length - 1][1], q = row(number.get('q'))[number.get('u')];
        voice.set(!step ? L('Every score is 0, so every symbol gets the same chance.', '所有分数都是 0，每个符号机会均等。') : L(`After ${step} steps it needs ${num(c)} questions per letter. After q, it gives u ${pct(q)}.`, `走了 ${step} 步，每个字母要 ${num(c)} 个问题。q 后面，它给 u ${pct(q)}。`));
      }
      body.append(bar(go, tab), maps, pic.host, voice.say, voice.heard); reset();
      new ResizeObserver(() => { paint(); map(draw[1], a => truth.subarray(a * V, a * V + V)); }).observe(maps);
      return o => { rate = o.rate || rate; run(); };
    }
  };
  Z.start(make);
})();
