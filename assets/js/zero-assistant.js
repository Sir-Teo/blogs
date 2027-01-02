/* Chapter 6, the assistant. Three models from assistant.py run in the page: taught by examples, paid without a leash, and
   paid on one. Their replies here are made here. The curves in the third figure were recorded while the program ran. */
(function () {
  'use strict';
  const K = window.QuietKit, Z = window.ZeroKit, { L, el, button, bar, tabs, range, clamp, r1, num, word, line, dot, path, picture, speaker, BLUE, GREY, LINE, HAIR } = K, { pct } = Z;
  const model = Z.once(name => Z.weights(name).then(w => ({ ...Z.gpt(w), cut: Z.pieces(w) }))), record = Z.once(() => Z.get('rewards.json', 'json')), fail = body => e => { console.error(e); window.figureFailed(body.closest('figure')); };
  const wait = (body, fn) => { let go = null, asked = null; record().then(x => { go = fn(x); if (asked) go(asked); }).catch(fail(body)); return o => { if (go) go(o); else asked = o; }; };
  const obeys = (w, text) => (text.toLowerCase().match(/[a-z]+/g) || []).includes(w), prompt = (m, w) => [0, m.cut.names.length, ...m.cut.encode(w + ' '), m.cut.names.length + 1];
  // The reply with the word it was asked for picked out.
  const marked = (w, text) => text.split(/([A-Za-z]+)/).map(t => t.toLowerCase() === w ? el('mark', {}, t) : t);

  const make = {
    'z6-ask': body => wait(body, d => {
      const kinds = [['pieces', L('Before', '教之前')], ['taught', L('After examples', '看过例子')], ['cheat', L('After rewards', '给过奖励')], ['assistant', L('On a leash', '拴上绳子')]], voice = speaker(), page = el('p', { class: 'zr-page', lang: 'en', 'aria-live': 'off' });
      let kind = 'assistant', w = 'cannon', timer = 0, run = 0, rand = Z.dice(3); const count = Object.fromEntries(kinds.map(([k]) => [k, [0, 0]]));
      const input = el('input', { type: 'text', class: 'z1-input', maxlength: 14, value: w, 'aria-label': L('A word', '一个词'), spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off' }), tab = tabs(L('Which model', '哪个模型'), kinds, k => { kind = k; tab.set(k); ask(); });
      const go = button(L('Ask', '提问'), () => ask(), 'q-go'), other = button(L('Another word', '换个词'), () => { w = input.value = d.hidden[Math.floor(rand() * d.hidden.length)]; ask(); });
      input.addEventListener('input', () => { clearTimeout(timer); run++; w = input.value.toLowerCase().replace(/[^a-z]/g, ''); }); input.addEventListener('keydown', e => { if (e.key === 'Enter') ask(); });
      async function ask() {
        clearTimeout(timer); const me = ++run, k = kind, q = w; if (!q) return; page.replaceChildren(el('i', { class: 'zr-caret' })); let m;
        voice.set(L('Loading this model, about a megabyte…', '正在载入这个模型，约 1 MB……')); try { m = await model(k); } catch (e) { fail(body)(e); return; } if (me !== run) return; voice.set(L('Writing…', '正在写……'));
        // The model from pieces.py has no symbols for asking, so it gets the request in plain words.
        const V = m.cut.names.length, plain = `Write a sentence with the word ${q} in it.`, from = k === 'pieces' ? [0, ...m.cut.encode(plain + ' ')] : prompt(m, q), out = []; 
        const text = () => out.map(i => m.cut.names[i]).join(''), paint = done => page.replaceChildren(...(k === 'pieces' ? [el('span', { class: 'z6-plain' }, plain + ' ')] : []), ...marked(q, text()), done ? '' : el('i', { class: 'zr-caret' }));
        const tick = () => {
          if (me !== run) return; const s = Array.from(m.scores([...from, ...out])).slice(0, V), id = Z.roll(Z.heat(s, .8), rand()); if (id && out.length < 48) { out.push(id); paint(false); timer = setTimeout(tick, K.still.matches ? 0 : 50); return; }
          paint(true); const ok = obeys(q, text()), c = count[k]; c[0] += ok; c[1]++; voice.set((ok ? L('It used the word.', '它用上了这个词。') : L('It didn’t use the word.', '它没用上这个词。')) + L(` This model: ${c[0]} out of ${c[1]} so far.`, `这个模型到现在是 ${c[1]} 次里 ${c[0]} 次。`));
        };
        tick();
      }
      body.append(el('div', { class: 'q-bar' }, el('span', { class: 'q-label' }, L('Write a sentence with', '用这个词造句')), input, go, other), tab, page, voice.say, voice.heard); tab.set(kind); ask();
      return o => { if (o.kind) tab.set(kind = o.kind); if (o.word) w = input.value = o.word; ask(); };
    }),

    // One example, and what each piece of it costs. The question is free.
    'z6-mask': body => wait(body, d => {
      let at = 0; const host = el('div', { class: 'z6-pieces', lang: 'en' }), voice = speaker(), next = button(L('Another example', '换个例子'), () => { at = (at + 1) % d.examples.length; show(); }, 'q-go'); body.append(host, bar(next), voice.say, voice.heard);
      const show = () => model('taught').then(m => {
        const [w, s] = d.examples[at], V = m.cut.names.length, ask = prompt(m, w), ids = [...ask, ...m.cut.encode(s), 0], cost = ids.map((id, i) => i < ask.length ? 0 : -Math.log2(Z.softmax(m.scores(ids.slice(0, i)))[id])), name = id => id === V ? L('ask', '提问') : id === V + 1 ? L('answer', '回答') : id === 0 ? '¶' : m.cut.names[id].replace(/ /g, '\u00a0');
        host.replaceChildren(...ids.slice(1).map((id, j) => { const i = j + 1; return el('div', { class: i < ask.length ? 'free' : '' }, el('i', { style: `height:${r1(Math.min(14, cost[i]) * 6)}px` }), el('span', { class: id >= V ? 'sign' : '' }, name(id))); }));
        const sum = cost.reduce((a, b) => a + b), n = ids.length - ask.length; voice.set(L(`The question is free. The ${n} pieces of the answer cost ${Math.round(sum)} questions, ${num(sum / n, 1)} each.`, `提问不算分。回答的 ${n} 块一共要 ${Math.round(sum)} 个题，平均每块 ${num(sum / n, 1)} 个。`));
      }).catch(fail(body)); show(); return o => { at = o.at; show(); };
    }),

    // Practice with rewards, recorded. Two runs, one of them on a leash.
    'z6-reward': body => wait(body, d => {
      const voice = speaker(), runs = d.runs, N = runs[0].curve.length - 1; let on = 0, i = N; const list = el('div', { class: 'z6-replies', lang: 'en' });
      const chart = (title, k, hi, tick, marks) => picture(title, w => {
        const l = 38, r = 18, top = 28, h = 150, last = runs[0].curve[N][0], x = s => l + s / last * (w - l - r), y = v => top + (1 - clamp(v / hi)) * h; let m = word(title, 0, 12, '', 'start');
        for (const v of marks) m += line(l, y(v), w - r, y(v), v ? HAIR : LINE) + word(tick(v), l - 8, y(v) + 4, '', 'end'); for (const s of [0, last / 2, last]) m += word(s, x(s), top + h + 20);
        const draw = (q, ink, wide) => path(q.curve.map((c, j) => `${j ? 'L' : 'M'}${r1(x(c[0]))} ${r1(y(c[k]))}`).join(''), ink, wide); runs.forEach((q, j) => { if (j !== on) m += draw(q, '#d4d1cd', 2); }); m += draw(runs[on], BLUE, 2.5) + dot(x(runs[on].curve[i][0]), y(runs[on].curve[i][k]), 5, BLUE) + word(L('steps', '步'), (l + w - r) / 2, top + h + 38);
        return [top + h + 44, m];
      });
      const a = chart(L('Replies that use the word', '用上了这个词的回答'), 1, 1, v => pct(v), [0, .5, 1]), top = Math.ceil(Math.max(...runs.flatMap(q => q.curve.map(c => c[2])))), b = chart(L('Questions per letter, for the model from before', '原来的模型每个字母要问的题数'), 2, top, v => v, Array.from({ length: top + 1 }, (_, v) => v));
      const tab = tabs(L('Which run', '哪一次'), runs.map((q, j) => [j, L(q.name, q.zh)]), j => { on = j; show(); }), slide = range(L('Steps', '步数'), 0, N, v => String(runs[0].curve[v][0]), v => { i = v; show(); });
      function show() {
        tab.set(on); slide.set(i); a.kick(); b.kick(); const c = runs[on].curve[i]; list.replaceChildren(...runs[on].replies[i].map((t, j) => el('p', {}, el('b', {}, d.words[j]), el('span', {}, ...marked(d.words[j], t)))));
        voice.set(L(`After ${c[0]} steps, ${pct(c[1])} of its replies use the word, and they cost the model from before ${num(c[2])} questions per letter.`, `${c[0]} 步之后，${pct(c[1])} 的回答用上了这个词，原来的模型读这些回答，每个字母要问 ${num(c[2])} 个题。`));
      }
      body.append(tab, el('div', { class: 'z6-charts' }, a.host, b.host), bar(slide), voice.say, voice.heard, list); show(); return o => { if (o.on !== undefined) on = o.on; if (o.i !== undefined) i = o.i < 0 ? N : o.i; show(); };
    })
  };
  Z.start(make);
})();
