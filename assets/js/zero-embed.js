/* Part 3, places. The map, the learning rates and the overfitting run are recorded by _tools/zero-to-hero/record.py.
   The model in the second figure is the one embed.py trains, running in the browser. */
(function () {
  'use strict';
  const K = window.QuietKit, Z = window.ZeroKit, { L, el, button, bar, tabs, range, clamp, mix, r1, num, word, line, dot, path, picture, speaker, BLUE, RED, INK, GREY, LINE, HAIR } = K, { pct, quoted, esc } = Z;
  const record = Z.once(() => Z.get('embed.json', 'json')), later = (body, fn) => { let go = null, asked = null; record().then(r => { go = fn(r); if (asked) go(asked); }).catch(e => { console.error(e); window.figureFailed(body.closest('figure')); }); return o => { if (go) go(o); else asked = o; }; };
  const groups = { vowels: c => 'aeiou'.includes(c), digits: c => /\d/.test(c), capitals: c => /[A-Z]/.test(c), marks: c => /[^A-Za-z0-9]/.test(c) };

  const make = {
    // Where each symbol sits while the model trains.
    'z3-map': (body, d) => later(body, ({ map }) => {
      const S = d.symbols, last = map.at.length - 1; let t = last, lit = 'vowels'; const voice = speaker();
      let ex = 0, ey = 0; for (const a of map.at) for (const p of a) { ex = Math.max(ex, Math.abs(p[0])); ey = Math.max(ey, Math.abs(p[1])); }
      const pic = picture(L('The map of symbols', '符号地图'), w => {
        const h = Math.min(w * .72, 480), sy = h / (2.1 * ey), sx = Math.min(w / (2.15 * ex), sy * 1.8), lo = Math.floor(t), a = map.at[lo], b = map.at[Math.min(last, lo + 1)], f = t - lo; let m = line(w / 2, 0, w / 2, h, HAIR) + line(0, h / 2, w, h / 2, HAIR), top = '';
        S.forEach((c, i) => { const x = w / 2 + mix(a[i][0], b[i][0], f) * sx, y = h / 2 - mix(a[i][1], b[i][1], f) * sy, on = groups[lit](c), name = c === ' ' ? L('space', '空格') : c === '\n' ? L('line break', '换行') : esc(c), tag = `<text x="${r1(x)}" y="${r1(y + 5)}" class="${on ? 'one halo' : ''}" style="font-size:${c === ' ' || c === '\n' ? 11 : 15}px${on ? '' : ';fill:#a5a29e'}" text-anchor="middle">${name}</text>`; if (on) top += tag; else m += tag; });
        return [h, m + top];
      });
      const slide = range(L('Training', '训练'), 0, last, v => L(`step ${map.steps[v]}`, `第 ${map.steps[v]} 步`), v => { pic.stop(); t = v; show(); });
      const tab = tabs(L('Light up', '点亮'), [['vowels', L('Vowels', '元音')], ['digits', L('Digits', '数字')], ['capitals', L('Capitals', '大写字母')], ['marks', L('Punctuation', '标点')]], k => { lit = k; show(); });
      const go = button(L('Train', '训练'), () => { const from = t >= last ? 0 : t; pic.move(5200 * (last - from) / last, k => { t = mix(from, last, k); slide.set(Math.floor(t)); }, () => { t = last; show(); }); }, 'q-go');
      function show() { tab.set(lit); slide.set(Math.floor(t)); pic.kick(); const k = Math.floor(t); voice.set(!k ? L('Before training, every symbol sits at a random spot.', '训练之前，每个符号都在随机的位置。') : L(`After ${map.steps[k].toLocaleString('en-US')} steps this model needs ${num(map.bits[k])} questions per letter.`, `训练 ${map.steps[k]} 步之后，这个模型每个字母要 ${num(map.bits[k])} 个问题。`)); }
      body.append(tab, pic.host, bar(go, slide), voice.say, voice.heard); show();
      return o => { if (o.lit) lit = o.lit; if (o.at !== undefined) t = clamp(o.at, 0, last); pic.stop(); show(); if (o.play) { t = 0; go.click(); } };
    }),

    // Six letters, their places, the detectors, and the bars.
    'z3-inside'(body, d) {
      const inside = el('div', { class: 'z3-inside' }), six = el('div', { class: 'z3-six', 'aria-hidden': 'true' }), dets = el('canvas', { role: 'img', 'aria-label': L('The 512 detectors. Blue is on, orange is off.', '512 个探测器。蓝色是开，橙色是关。') }); let writer = null;
      inside.append(el('div', {}, el('p', { class: 'q-label' }, L('The last six letters and their places', '最后六个字母和它们的位置')), six), el('div', {}, el('p', { class: 'q-label' }, L('512 detectors', '512 个探测器')), dets));
      const tint = v => v > 0 ? `rgba(1,85,191,${Math.min(1, v)})` : `rgba(194,80,10,${Math.min(1, -v)})`;
      Z.weights('embed').then(w => {
        const m = Z.mlp(w), seen = new Map(), run = t => { const k = t.slice(-6) + '|' + Math.min(6, t.length); if (!seen.has(k)) seen.set(k, m.run(t)); return seen.get(k); };
        writer = Z.writer(body, { seed: 4, start: 'The ', inside, see: () => 6, next: t => { const p = run(t).p; return m.symbols.map((c, i) => [c, p[i]]); },
          say(t, list) {
            const r = run(t); six.replaceChildren(...r.ids.map((id, k) => el('div', {}, el('span', {}, m.symbols[id] === '\n' ? '¶' : m.symbols[id] === ' ' ? '_' : m.symbols[id]), ...Array.from(r.x.subarray(k * m.width, (k + 1) * m.width), v => el('i', { style: `background:${tint(v / 2)}` })))));
            const W = dets.clientWidth, D = Math.min(3, devicePixelRatio || 1), cols = 32, s = W * D / cols; if (W) { dets.width = W * D; dets.height = Math.round(s * 16); const g = dets.getContext('2d'); r.h.forEach((v, i) => { const x = Math.round(i % cols * s), y = Math.round(Math.floor(i / cols) * s); g.fillStyle = tint(v * v * v); g.fillRect(x, y, Math.round((i % cols + 1) * s) - x - 1, Math.round((Math.floor(i / cols) + 1) * s) - y - 1); }); }
            return L(`Its best guess is ${quoted(list[0][0])}, at ${pct(list[0][1])}.`, `它最看好${quoted(list[0][0])}，${pct(list[0][1])}。`);
          } });
        if (asked) writer.set(asked);
      }).catch(e => { console.error(e); window.figureFailed(body.closest('figure')); });
      let asked = null; return o => { if (writer) writer.set(o); else asked = o; };
    },

    // Seven learning rates on the same model.
    'z3-rate': (body, d) => later(body, ({ rates }) => {
      let on = 3; const voice = speaker(), N = rates[0].curve[rates[0].curve.length - 1][0];
      const pic = picture(L('Training with different learning rates', '不同学习率下的训练'), w => {
        const l = 30, r = 18, top = 12, h = 210, lo = 2, hi = 7, x = s => l + s / N * (w - l - r), y = v => top + (hi - clamp(v, lo, hi)) / (hi - lo) * h; let m = '';
        for (let v = lo; v <= hi; v++) m += line(l, y(v), w - r, y(v), v === lo ? LINE : HAIR) + word(v, l - 12, y(v) + 4); for (let s = 0; s <= N; s += 1000) m += word(s, x(s), top + h + 20);
        const draw = (q, ink, wide) => path(q.curve.map(([s, v], i) => `${i ? 'L' : 'M'}${r1(x(s))} ${r1(y(v))}`).join(''), ink, wide);
        rates.forEach((q, i) => { if (i !== on) m += draw(q, '#d4d1cd', 1.5); }); m += draw(rates[on], BLUE, 2.5); const e = rates[on].curve[rates[on].curve.length - 1]; m += dot(x(e[0]), y(e[1]), 4, BLUE) + word(L('steps', '步'), (l + w - r) / 2, top + h + 38); return [top + h + 44, m];
      });
      const slide = range(L('Learning rate', '学习率'), 0, rates.length - 1, v => String(rates[v].rate), v => { on = v; show(); });
      function show() { slide.set(on); pic.kick(); const e = rates[on].curve[rates[on].curve.length - 1][1], best = rates.reduce((a, b) => b.curve[b.curve.length - 1][1] < a.curve[a.curve.length - 1][1] ? b : a); voice.set(L(`With steps of ${rates[on].rate} it ends at ${num(e)} questions per letter${best === rates[on] ? ', the best of the seven' : ''}.`, `步子为 ${rates[on].rate} 时，最后每个字母要 ${num(e)} 个问题${best === rates[on] ? '，是七个里最好的' : ''}。`)); }
      body.append(pic.host, bar(slide), voice.say, voice.heard); show(); return o => { on = o.on; show(); };
    }),

    // A model big enough to learn its text by heart.
    'z3-fit': (body, d) => later(body, ({ fit }) => {
      let i = 1; const c = fit.curve, last = c.length - 1, voice = speaker(), low = c.reduce((a, b, k) => b[2] < c[a][2] ? k : a, 0), N = c[last][0];
      const pic = picture(L('Questions per letter while a large model trains', '大模型训练时每个字母的问题数'), w => {
        const l = 30, r = w < 560 ? 14 : 140, top = 12, h = 210, hi = 3.5, x = s => l + s / N * (w - l - r), y = v => top + (hi - clamp(v, 0, hi)) / hi * h, draw = (k, ink, to, rest) => path(c.slice(0, to + 1).map((p, j) => `${j ? 'L' : 'M'}${r1(x(p[0]))} ${r1(y(p[k]))}`).join(''), ink, 2, rest); let m = '';
        for (let v = 0; v <= 3; v++) m += line(l, y(v), w - r, y(v), v ? HAIR : LINE) + word(v, l - 12, y(v) + 4); for (let s = 0; s <= N; s += N / 4) m += word(s ? s / 1000 + 'k' : 0, x(s), top + h + 20);
        m += line(x(c[i][0]), top, x(c[i][0]), top + h, GREY) + draw(1, GREY, i) + draw(2, BLUE, i) + dot(x(c[i][0]), y(c[i][1]), 4.5, '#fff', GREY, 2) + dot(x(c[i][0]), y(c[i][2]), 5, BLUE);
        const near = w < 560, px = near ? x(c[i][0]) + (i > last / 2 ? -10 : 10) : w - r + 10, side = near && i > last / 2 ? 'end' : 'start', push = near ? 0 : Math.max(0, 16 - (y(c[i][1]) - y(c[i][2]))) / 2; m += word(L('new text', '新的段落'), px, y(c[i][2]) - push - (near ? 10 : -4), 'one halo', side) + word(near ? L('learned text', '学过的') : L('text it learned from', '学过的段落'), px, y(c[i][1]) + push + (near ? 18 : 4), 'halo', side) + word(L('steps', '步'), (l + w - r) / 2, top + h + 38);
        return [top + h + 44, m];
      });
      const slide = range(L('Steps', '步数'), 1, last, v => c[v][0].toLocaleString('en-US'), v => { i = v; show(); });
      function show() { slide.set(i); pic.kick(); voice.set(L(`${num(c[i][1])} on text it learned from, ${num(c[i][2])} on new text.${i === low ? ' This is the best it gets on new text.' : i > low ? ' The first keeps falling. The second is going the wrong way.' : ''}`, `学过的段落 ${num(c[i][1])}，新的段落 ${num(c[i][2])}。${i === low ? '在新段落上，这是它最好的时候。' : i > low ? '前一个还在降，后一个已经往回走了。' : ''}`)); }
      body.append(pic.host, bar(slide), voice.say, voice.heard); show(); return o => { i = o.best ? low : o.end ? last : o.i; show(); };
    })
  };
  Z.start(make, 3);
})();
