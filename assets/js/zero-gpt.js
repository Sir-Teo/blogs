/* Part 4, attention. The first and third figures run the model that gpt.py trains. The arrows in the second are made up. */
(function () {
  'use strict';
  const K = window.QuietKit, Z = window.ZeroKit, { L, el, button, bar, tabs, range, clamp, r1, num, word, line, dot, path, picture, handle, speaker, BLUE, RED, INK, GREY, LINE, HAIR } = K, { pct, quoted, named } = Z;
  const model = Z.once(() => Z.weights('gpt').then(Z.gpt)), fail = body => e => { console.error(e); window.figureFailed(body.closest('figure')); };
  const loading = body => { const p = el('p', { class: 'q-say' }, L('Loading the model, under a megabyte…', '正在载入模型，不到 1 MB……')); body.append(p); return () => p.remove(); };

  const make = {
    'z4-write'(body, d) {
      let writer = null, asked = null, heat = 8; const done = loading(body), number = new Map(d.symbols.map((c, i) => [c, i])), slide = range(L('Heat', '热度'), 1, 15, v => num(v / 10, 1), v => { heat = v; slide.set(v); if (writer) writer.paint(); });
      model().then(m => {
        done(); slide.set(heat); const ids = t => [0, ...[...t].map(c => number.get(c))], clean = s => [...s.replace(/[\u2018\u2019]/g, '\'').replace(/[\u201c\u201d]/g, '"')].filter(c => number.has(c) && c !== '\n').join('');
        writer = Z.writer(body, { seed: 21, start: 'I trained', stop: 420, see: () => 0, tools: [slide], prompt: L('Write the beginning yourself', '自己写个开头'), allowed: c => number.has(c) && c !== '\n',
          next: t => { const p = Z.heat(m.scores(ids(t)), heat / 10); return d.symbols.map((c, i) => [c, p[i]]); },
          say: (t, list) => L(`${quoted(list[0][0]).replace(/^./, c => c.toUpperCase())} is the best bet, at ${pct(list[0][1])}.`, `最可能是${quoted(list[0][0])}，${pct(list[0][1])}。`) });
        if (asked) set(asked);
      }).catch(fail(body));
      const set = o => { if (o.heat) { heat = o.heat; slide.set(heat); } writer.set(o); };
      return o => { if (writer) set(o); else asked = o; };
    },

    // One letter asks, the ones before it answer. Two numbers each, so that they can be drawn.
    'z4-mix'(body) {
      const past = [['p', -.8, -.95], ['a', .95, -.8], ['n', -.9, -.45], ['d', -.7, -.1], ['a', .9, .25], ['s', -.95, .6]]; let q = [2.6, .2]; const voice = speaker(), host = el('div', { class: 'z4-pair' }), bars = el('div', { class: 'z4-bars', lang: 'en' });
      const pic = picture(L('A query among six keys', '六个键中间的一个查询'), w => {
        const h = Math.min(w, 330), s = h / 2 / 3.3, cx = w / 2, cy = h / 2, sh = shares(); let m = line(0, cy, w, cy, HAIR) + line(cx, 0, cx, h, HAIR) + word(L('vowel', '元音'), w - 2, cy - 7, '', 'end') + word(L('consonant', '辅音'), 2, cy - 7, '', 'start') + word(L('recent', '近'), cx + 7, 12, '', 'start') + word(L('long ago', '远'), cx + 7, h - 4, '', 'start');
        past.forEach(([c, x, y], i) => { const a = cx + x * 2.4 * s, b = cy - y * 2.4 * s; m += line(cx, cy, a, b, '#d4d1cd', 1.5) + dot(a, b, 11, '#fff', INK, 1 + 3 * sh[i]) + word(c, a, b + 4, 'k'); });
        const x = cx + q[0] * s, y = cy - q[1] * s; m += line(cx, cy, x, y, BLUE, 3) + dot(x, y, 8, BLUE) + dot(cx, cy, 2.5, INK); grip.put(x, y); pic.back = (a, b) => [(a - cx) / s, (cy - b) / s]; return [h, m];
      });
      const grip = handle(pic, L('What the letter is looking for. Arrow keys turn it.', '这个字母在找什么。用方向键转动。'), [-180, 180], (a, b) => set(pic.back(a, b)), k => { const t = Math.atan2(q[1], q[0]) + k * .12, l = Math.hypot(...q); set([l * Math.cos(t), l * Math.sin(t)]); });
      const shares = () => Array.from(Z.softmax(past.map(([, x, y]) => q[0] * x + q[1] * y)));
      function set(v) { const l = Math.hypot(...v) || .01, k = Math.min(1, 3.1 / l); q = [v[0] * k, v[1] * k]; show(); }
      function show() {
        pic.kick(); const sh = shares(), best = sh.indexOf(Math.max(...sh)); grip.now(Math.round(Math.atan2(q[1], q[0]) * 57.3), pct(sh[best]));
        bars.replaceChildren(...past.map(([c], i) => el('div', { class: i === best ? 'on' : '' }, el('b', {}, pct(sh[i])), el('i', { style: `height:${r1(sh[i] * 130)}px` }), el('span', {}, c))), el('div', { class: 'z4-now' }, el('b', {}), el('span', {}, '?')));
        const want = [q[0] > .8 ? L('a vowel', '元音') : q[0] < -.8 ? L('a consonant', '辅音') : '', q[1] > .8 ? L('something recent', '近处的字母') : q[1] < -.8 ? L('something from long ago', '远处的字母') : ''].filter(Boolean).join(L(' and ', '，而且是')); const second = ['first', 'second'], n = best === 1 ? L('the first a', '第一个 a') : best === 4 ? L('the second a', '第二个 a') : `${past[best][0]}`;
        voice.set(want ? L(`It’s looking for ${want}, and takes ${pct(sh[best])} of its answer from ${n}.`, `它在找${want}，答案的 ${pct(sh[best])} 来自${n}。`) : L('With a short arrow it isn’t looking for anything in particular, so everyone gets a similar share.', '箭头很短，说明它没有特别想找什么，大家分到的差不多。'));
      }
      host.append(pic.host, bars); body.append(host, voice.say, voice.heard); show(); return o => set(o.q);
    },

    // The real thing. Press a letter to see where one head looks back to from there.
    'z4-look'(body, d) {
      const number = new Map(d.symbols.map((c, i) => [c, i])); let text = 'A cannon jumps over a piece to capture another cannon', at = text.length - 1, layer = 0, head = 0, looks = null, done = loading(body), asked = null;
      const voice = speaker(), host = el('div', { class: 'z4-text', lang: 'en', role: 'group', 'aria-label': L('Letters. Press one to see where it looks.', '字母。点一个，看它在看哪里。') }), A = tabs(L('Layer', '层'), [0, 1, 2, 3].map(i => [i, String(i + 1)]), k => { layer = k; show(); }), B = tabs(L('Head', '头'), [0, 1, 2, 3].map(i => [i, String(i + 1)]), k => { head = k; show(); });
      const input = el('input', { type: 'text', class: 'z1-input', maxlength: 90, value: text, 'aria-label': L('A sentence', '一个句子'), spellcheck: 'false', autocomplete: 'off' }); input.addEventListener('input', () => { text = [...input.value].filter(c => number.has(c) && c !== '\n').join('') || 'a'; at = text.length - 1; read(); });
      function read() { model().then(m => { if (done) { done(); done = null; body.append(host, el('div', { class: 'q-bar' }, el('span', { class: 'q-label' }, L('Layer', '层')), A, el('span', { class: 'q-label' }, L('Head', '头')), B), voice.say, voice.heard, el('label', { class: 'z1-own' }, el('span', { class: 'q-label' }, L('Or type your own', '或者自己写一句')), input)); } looks = m.looks([0, ...[...text].map(c => number.get(c))]); build(); if (asked) { const o = asked; asked = null; set(o); } }).catch(fail(body)); }
      function build() { host.replaceChildren(); let w = null; [...text].forEach((c, i) => { if (!w) { w = el('span', { class: 'z1-word' }); host.append(w); } const b = el('button', { type: 'button', click: () => { at = i; show(); } }, c); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { at = i; show(); } }); w.append(b); if (c === ' ') w = null; }); show(); }
      function show() {
        A.set(layer); B.set(head); const p = looks[layer][head][at + 1], all = host.querySelectorAll('button'); all.forEach((b, i) => { const v = i <= at ? p[i + 1] : 0; b.style.background = v ? `rgba(1,85,191,${r1(Math.sqrt(v) * 90) / 100})` : ''; b.classList.toggle('light', v > .3); b.classList.toggle('on', i === at); b.classList.toggle('later', i > at); });
        const order = [...p.keys()].sort((a, b) => p[b] - p[a]), where = i => i ? i - 1 === at ? L('itself', '它自己') : L(`${quoted(text[i - 1])}, ${at + 1 - i} back`, `往前 ${at + 1 - i} 个的${quoted(text[i - 1])}`) : L('the start', '段落开头'), one = order[0];
        voice.set(L(`From ${quoted(text[at])}, this head takes ${pct(p[one])} from ${where(one)}${order.length > 1 ? ` and ${pct(p[order[1]])} from ${where(order[1])}` : ''}.`, `从${quoted(text[at])}出发，这个头有 ${pct(p[one])} 来自${where(one)}${order.length > 1 ? `，${pct(p[order[1]])} 来自${where(order[1])}` : ''}。`));
      }
      function set(o) { if (o.text && o.text !== text) { text = input.value = o.text; at = o.at ?? text.length - 1; looks = null; asked = { ...o, text: undefined }; read(); return; } if (o.layer) layer = o.layer - 1; if (o.head) head = o.head - 1; if (o.at !== undefined) at = o.at; show(); }
      read(); return o => { if (looks) set(o); else asked = o; };
    },

    'z4-parts'(body) { let go = null, asked = null; Z.get('gpt-parts.json', 'json').then(list => { go = Z.rows(body, list, { top: 6.5, label: L('Questions per letter on hidden paragraphs after 1,500 steps. Shorter is better.', '训练 1,500 步后，面对没见过的段落，平均每个字母要问几个是非题。越短越好。') }); if (asked) go(asked); }).catch(fail(body)); return o => { if (go) go(o); else asked = o; }; }
  };
  Z.start(make, 4);
})();
