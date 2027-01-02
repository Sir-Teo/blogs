/* Chapter 1, counting. Everything here is counted in the browser from blog.txt, the same way count.py does it. */
(function () {
  'use strict';
  const K = window.QuietKit, Z = window.ZeroKit, { L, el, button, bar, tabs, clamp, r1, word, line, dot, block, path, picture, speaker, BLUE, RED, INK, GREY, LINE, HAIR, PALE, WARM } = K, { esc, pct, named, quoted } = Z;
  const many = n => n.toLocaleString('en-US');

  const make = {
    'z1-write'(body, d) {
      const w = Z.writer(body, { seed: 11, start: 'Th', see: () => 1, next: t => { const p = d.chances(t, 1); return d.symbols.map((c, i) => [c, p[i]]); },
        say(t, list) { const [c, p] = list[0], last = t.slice(-1); return last ? L(`After ${quoted(last)}, ${quoted(c)} is the best bet, at ${pct(p)}.`, `${quoted(last)}后面最可能是${quoted(c)}，${pct(p)}。`) : L(`A paragraph starts with ${quoted(c)} ${pct(p)} of the time.`, `有 ${pct(p)} 的段落以${quoted(c)}开头。`); } });
      return o => w.set(o);
    },

    // Which letter follows which. One row per letter that was there, one column per letter that came next.
    'z1-table'(body, d) {
      const all = [' ', ...'abcdefghijklmnopqrstuvwxyz'], N = all.length, rows = all.map(a => d.follow(a)), voice = speaker(); let on = ['q', 'u'];
      const list = el('div', { class: 'z1-after', lang: 'en' }), pic = picture(L('Table of letter pairs', '字母对的表格'), w => {
        const left = 46, top = 22, s = Math.min(22, (w - left - 2) / N), x0 = w < 500 ? Math.max(left, (w - s * N) / 2) : left - 12, at = i => x0 + i * s, over = i => top + i * s; let m = '';
        rows.forEach((r, i) => all.forEach((c, j) => { const p = (r.of.get(c) || 0) / r.total; if (p > .0005) m += `<rect x="${r1(at(j))}" y="${r1(over(i))}" width="${r1(s - 1)}" height="${r1(s - 1)}" fill="${BLUE}" opacity="${r1(Math.sqrt(p) * 100) / 100}"/>`; }));
        const f = s < 14 ? 9 : 12, i0 = all.indexOf(on[0]), j0 = all.indexOf(on[1]);
        all.forEach((c, i) => { const k = c === ' ' ? '_' : c; m += `<text x="${r1(at(i) + s / 2 - .5)}" y="${top - 7}" font-size="${f}" style="font-size:${f}px" class="${i === j0 ? 'one' : ''}" text-anchor="middle">${k}</text><text x="${r1(x0 - 9)}" y="${r1(over(i) + s / 2 + f * .34)}" style="font-size:${f}px" class="${i === i0 ? 'one' : ''}" text-anchor="middle">${k}</text>`; });
        m += `<rect x="${r1(at(0) - 1.5)}" y="${r1(over(i0) - 1.5)}" width="${r1(N * s + 2)}" height="${r1(s + 2)}" fill="none" stroke="${INK}"/><rect x="${r1(at(j0) - 1.5)}" y="${r1(over(i0) - 1.5)}" width="${r1(s + 2)}" height="${r1(s + 2)}" fill="none" stroke="${INK}" stroke-width="2"/>`;
        pic.cell = (x, y) => [all[clamp(Math.floor((y - top) / s), 0, N - 1)], all[clamp(Math.floor((x - x0) / s), 0, N - 1)]];
        return [top + N * s + 4, m];
      });
      function show(a, b) {
        on = [a, b]; const r = d.follow(a), n = r.of.get(b) || 0, best = [...r.of].sort((p, q) => q[1] - p[1]).slice(0, 8); pic.kick();
        list.replaceChildren(...best.map(([c, k]) => el('div', { class: c === b ? 'on' : '' }, el('span', { class: c === ' ' || c === '\n' ? 'small' : '' }, named(c)), el('i', { style: `width:${r1(k / best[0][1] * 62)}%` }), el('b', {}, pct(k / r.total)))));
        voice.set(L(`${quoted(a).replace(/^./, c => c.toUpperCase())} came up ${many(r.total)} times. ${n ? many(n) : 'None'} of them had ${quoted(b)} next${n ? `, or ${pct(n / r.total)}` : ''}.`, `${quoted(a)}出现了 ${many(r.total)} 次，后面跟着${quoted(b)}的有 ${many(n)} 次${n ? `，占 ${pct(n / r.total)}` : ''}。`));
      }
      const point = e => { const c = pic.cell(...pic.at(e)); if (c[0] !== on[0] || c[1] !== on[1]) show(...c); };
      pic.host.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') point(e); }); pic.host.addEventListener('click', point);
      pic.host.tabIndex = 0; pic.host.setAttribute('role', 'group'); pic.host.setAttribute('aria-label', L('Table of letter pairs. Arrow keys move the square.', '字母对的表格。用方向键移动方框。'));
      pic.host.addEventListener('keydown', e => { const m = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]; if (!m) return; e.preventDefault(); show(all[(all.indexOf(on[0]) + m[0] + N) % N], all[(all.indexOf(on[1]) + m[1] + N) % N]); });
      body.append(el('div', { class: 'z1-pair' }, pic.host, el('div', {}, voice.say, voice.heard, list))); show('q', 'u');
      return o => show(...o.pair);
    },

    // How surprised the counter is by each letter of a sentence.
    'z1-bits'(body, d) {
      const text0 = 'In 1960 they published six pages showing that you can\'t avoid a sunflower for ever.'; let n = 1, text = text0;
      const voice = speaker(), row = el('div', { class: 'z1-letters', lang: 'en' }), input = el('input', { type: 'text', class: 'z1-input', maxlength: 120, 'aria-label': L('A sentence to measure', '要测量的句子'), spellcheck: 'false', autocomplete: 'off', value: text0 });
      const tab = tabs(L('Letters it remembers', '它记得几个字母'), [[0, L('No memory', '没有记忆')], [1, L('One letter', '一个字母')], [2, L('Two', '两个')], [3, L('Three', '三个')]], k => { n = k; paint(); });
      function paint() {
        tab.set(n); const clean = [...text].filter(c => d.symbols.includes(c) && c !== '\n').join(''); let sum = 0, worst = ['', 0];
        row.replaceChildren(); let i = 0, group = null;
        for (const c of clean) { const b = -Math.log2(d.chance(clean.slice(0, i), n, c)); sum += b; if (b > worst[1]) worst = [c, b]; if (!group) { group = el('span', { class: 'z1-word' }); row.append(group); } group.append(el('span', { class: 'z1-letter', title: `${named(c)}: ${b.toFixed(1)}` }, el('i', { style: `height:${r1(b * 5)}px`, class: b > 8 ? 'high' : '' }), el('span', {}, c))); if (c === ' ') group = null; i++; }
        voice.set(i ? L(`${Math.round(sum)} questions for ${i} letters, so ${(sum / i).toFixed(2)} each. The worst was ${quoted(worst[0])}, at ${worst[1].toFixed(1)}.`, `${i} 个字母一共问了 ${Math.round(sum)} 个问题，平均 ${(sum / i).toFixed(2)} 个。最难猜的是${quoted(worst[0])}，${worst[1].toFixed(1)} 个。`) : L('Type something in English.', '输入一些英文。'));
      }
      input.addEventListener('input', () => { text = input.value; paint(); });
      body.append(tab, row, voice.say, voice.heard, el('label', { class: 'z1-own' }, el('span', { class: 'q-label' }, L('Or type your own', '或者自己写一句')), input)); paint();
      return o => { if (o.n !== undefined) n = o.n; if (o.text) text = input.value = o.text; paint(); };
    },

    // The longer the memory, the better it recites and the worse it copes with anything new.
    'z1-memory'(body, d) {
      const old = [0, 3.62, 2.85, 2.14, 1.67, 1.40, 1.22, 1.10], fresh = [0, 3.62, 2.95, 2.50, 2.55, 2.97, 3.56, 4.14]; let n = 3, go = 0;
      const voice = speaker(), sample = el('p', { class: 'zr-page z1-sample', lang: 'en' });
      const slide = K.range(L('Memory', '记忆'), 1, 7, v => L(v === 1 ? '1 letter' : v + ' letters', v + ' 个字母'), v => { n = v; paint(); });
      const pic = picture(L('Questions per letter against letters of memory', '每个字母的问题数，随记忆长度变化'), w => {
        const l = 30, r = w < 560 ? 74 : 150, top = 14, h = 200, x = k => l + (k - 1) / 6 * (w - l - r), y = v => top + (4.5 - v) / 4.5 * h; let m = '';
        for (let v = 0; v <= 4; v++) m += line(l, y(v), w - r, y(v), v ? HAIR : LINE) + word(v, l - 12, y(v) + 4); for (let k = 1; k <= 7; k++) m += word(k, x(k), top + h + 20, k === n ? 'k' : '');
        m += line(x(n), top, x(n), top + h, GREY); const draw = a => a.slice(1).map((v, i) => `${i ? 'L' : 'M'}${r1(x(i + 1))} ${r1(y(v))}`).join('');
        m += path(draw(old), GREY, 2) + path(draw(fresh), BLUE, 2) + dot(x(n), y(old[n]), 4.5, '#fff', GREY, 2) + dot(x(n), y(fresh[n]), 5, BLUE);
        m += word(L('new text', '新的段落'), w - r + 10, y(fresh[7]) + 4, 'one', 'start') + word(w < 560 ? L('learned', '学过的') : L('text it learned from', '学过的段落'), w - r + 10, y(old[7]) + 4, '', 'start') + word(L('letters of memory', '记得的字母数'), (l + w - r) / 2, top + h + 40);
        return [top + h + 46, m];
      });
      function compose(seed) {
        const r = Z.dice(seed), out = []; let t = ''; while (t.length < 190) { const row = d.follow(d.seen(t, n)), keys = [...row.of.keys()], c = keys[Z.roll([...row.of.values()], r())]; if (c === '\n') { if (t.length < 110) { t = ''; out.length = 0; continue; } break; } t += c; out.push([c, keys.length === 1]); }
        return out;
      }
      function paint() {
        slide.set(n); pic.kick(); const out = compose(100 * n + go), only = out.filter(o => o[1]).length / out.length; sample.replaceChildren(); let run = null, was = null;
        for (const [c, one] of out) { if (one !== was) { run = el(one ? 'span' : 'mark'); sample.append(run); was = one; } run.textContent += c; }
        voice.set(L(`${old[n].toFixed(2)} questions per letter on text it learned from, ${fresh[n].toFixed(2)} on new text. In this sample it had a choice for ${Math.round((1 - only) * 100)}% of the letters.`, `学过的段落每个字母 ${old[n].toFixed(2)} 个问题，新的段落 ${fresh[n].toFixed(2)} 个。在这段样本里，${Math.round((1 - only) * 100)}% 的字母它有得选。`));
      }
      body.append(pic.host, bar(slide, button(L('Write another', '再写一段'), () => { go++; paint(); })), voice.say, voice.heard, sample); paint();
      return o => { n = o.n; paint(); };
    }
  };
  Z.start(make);
})();
