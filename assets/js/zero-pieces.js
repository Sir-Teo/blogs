/* Chapter 5, pieces. The list of merges comes from pieces.py. The browser cuts your text with it the way the program does,
   and the third figure runs the GPT that was trained on the pieces. */
(function () {
  'use strict';
  const K = window.QuietKit, Z = window.ZeroKit, { L, el, button, bar, range, clamp, num, speaker } = K, { pct } = Z;
  const model = Z.once(() => Z.weights('pieces').then(w => ({ ...Z.gpt(w), cut: Z.pieces(w) }))), list = Z.once(() => Z.get('merges.json', 'json')), fail = body => e => { console.error(e); window.figureFailed(body.closest('figure')); };
  const seen = s => s.replace(/ /g, '\u2423').replace(/\n/g, '¶'), many = n => n.toLocaleString('en-US');
  const wait = (body, load, fn) => { let go = null, asked = null; load().then(x => { go = fn(x); if (asked) go(asked); }).catch(fail(body)); return o => { if (go) go(o); else asked = o; }; };

  const make = {
    'z5-cut': (body, d) => wait(body, list, m => {
      const cut = Z.pieces(m), all = m.merges.length, stops = [0, 1, 2, 3, 5, 8, 12, 20, 35, 60, 100, 174, 300, 430, 650, all]; let at = stops.length - 1, text = 'A cannon jumps over a piece to capture. How many r\'s are in strawberry?';
      const voice = speaker(), out = el('p', { class: 'z5-text', lang: 'en' }), input = el('input', { type: 'text', class: 'z1-input', maxlength: 140, value: text, 'aria-label': L('Text to cut', '要切分的文字'), spellcheck: 'false', autocomplete: 'off' });
      const slide = range(L('Merges', '合并次数'), 0, stops.length - 1, v => many(stops[v]), v => { at = v; paint(); }); input.addEventListener('input', () => { text = [...input.value].filter(c => m.symbols.includes(c) && c !== '\n').join(''); paint(); });
      function paint() {
        slide.set(at); const ids = cut.encode(text, stops[at]), k = stops[at] - 1; out.replaceChildren(...ids.map(id => el('span', { title: `${id}` }, cut.names[id].replace(/ /g, '\u00a0')), ));
        const last = k >= 0 ? m.merges[k] : null, a = last && seen(cut.names[last[0]]), b = last && seen(cut.names[last[1]]);
        voice.set(L(`${text.length} letters in ${ids.length} pieces. ${last ? `Merge ${many(k + 1)} joined “${a}” and “${b}”, which stood side by side ${many(m.counts[k])} times.` : 'Every letter is on its own.'}`, `${text.length} 个字母，${ids.length} 块。${last ? `第 ${many(k + 1)} 次合并把“${a}”和“${b}”拼在一起，它们挨着出现了 ${many(m.counts[k])} 次。` : '每个字母单独一块。'}`));
      }
      const table = K.more(L('The pieces it found, in order', '它找到的块，按先后排列'), el('p', { class: 'z5-list', lang: 'en' }, m.merges.map((p, i) => seen(cut.names[m.symbols.length + i])).join('  ')));
      body.append(out, bar(slide), voice.say, voice.heard, el('label', { class: 'z1-own' }, el('span', { class: 'q-label' }, L('Or type your own', '或者自己写一句')), input), table); paint();
      return o => { if (o.text) text = input.value = o.text; if (o.at !== undefined) at = o.at < 0 ? stops.length - 1 : o.at; paint(); };
    }),

    'z5-size': body => wait(body, () => Z.get('pieces-sizes.json', 'json'), rows => Z.rows(body, rows, { top: 3, label: L('Questions per letter on hidden paragraphs, by the number of different pieces. Shorter is better.', '按块的种类数，面对没见过的段落，平均每个字母要问几个是非题。越短越好。') })),

    'z5-write': (body, d) => { const p = el('p', { class: 'q-say' }, L('Loading the model, about a megabyte…', '正在载入模型，约 1 MB……')); body.append(p); return wait(body, model, m => {
      p.remove(); let heat = 8, writer = null; const slide = range(L('Heat', '热度'), 1, 15, v => num(v / 10, 1), v => { heat = v; slide.set(v); writer.paint(); }), names = m.cut.names; slide.set(heat);
      writer = Z.writer(body, { seed: 9, start: 'I trained ', stop: 500, unit: L('piece', '块'), columns: 10, see: () => 0, tools: [slide], prompt: L('Write the beginning yourself', '自己写个开头'), allowed: c => m.symbols.includes(c) && c !== '\n',
        next: t => { const q = Z.heat(m.scores([0, ...m.cut.encode(t)]), heat / 10); return names.map((c, i) => [c, q[i]]); },
        say: (t, all) => { const c = all[0][0]; return L(`“${seen(c)}” is the best bet out of ${many(names.length)} pieces, at ${pct(all[0][1])}.`, `${many(names.length)} 块里最可能是“${seen(c)}”，${pct(all[0][1])}。`); } });
      return o => writer.set(o);
    }); }
  };
  Z.start(make);
})();
