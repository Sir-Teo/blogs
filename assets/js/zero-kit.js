/* What the figures of "Language models from zero" share: the text of this blog, a counter that reads it, the trained
   models of parts 3 to 6, the writing machine, and the ladder at the end of each part. Load it after quiet-kit.js.
   The models come from _tools/zero-to-hero/export.py. They give the same numbers as the PyTorch programs in the posts. */
(function () {
  'use strict';
  const K = window.QuietKit, { L, el, button, bar, clamp, r1, word, line, dot, block, BLUE, RED, INK, GREY, LINE, HAIR, PALE } = K;
  const base = (document.querySelector('[data-zero]') || { dataset: { zero: '/blogs/assets/data/zero/' } }).dataset.zero;
  const get = (name, how) => fetch(base + name).then(r => { if (!r.ok) throw new Error(name + ' ' + r.status); return r[how](); });
  const once = fn => { const kept = {}; return key => kept[key] = kept[key] || fn(key).catch(e => { delete kept[key]; throw e; }); };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pct = p => p >= .995 && p < 1 ? '>99%' : p >= .095 ? Math.round(p * 100) + '%' : p >= .0095 ? (p * 100).toFixed(0) + '%' : p > 0 ? '<1%' : '0%';
  const named = c => c === ' ' ? L('space', '空格') : c === '\n' ? L('end', '结尾') : c, quoted = c => c === ' ' ? L('a space', '空格') : c === '\n' ? L('the end of the paragraph', '段落结尾') : L(`“${c}”`, `“${c}”`);
  // A row of random numbers that is the same on every visit, until the reader asks for more of it.
  const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const roll = (p, r) => { let sum = 0; for (const x of p) sum += x; let at = r * sum; for (let i = 0; i < p.length; i++) { at -= p[i]; if (at < 0) return i; } return p.length - 1; };

  // ---- The text, and counting in it -----------------------------------------
  const corpus = once(async () => {
    const lines = (await get('blog.txt', 'text')).split('\n').slice(0, -1), symbols = [...new Set(lines.join('\n'))].sort();
    const test = lines.filter((l, i) => i % 10 === 0), train = lines.filter((l, i) => i % 10), pad = '\n'.repeat(8), book = pad + train.join(pad) + pad, kept = new Map();
    // What came after these letters? Look up every place they occur, as if leafing through the book.
    function follow(before) {
      let row = kept.get(before); if (row) return row; row = { total: 0, of: new Map() }; const n = before.length, edge = before.endsWith('\n');
      if (!n) for (const c of train.join('\n') + '\n') { row.of.set(c, (row.of.get(c) || 0) + 1); row.total++; }
      else for (let i = book.indexOf(before); i >= 0; i = book.indexOf(before, i + 1)) { const c = book[i + n]; if (c === undefined || edge && c === '\n') continue; row.of.set(c, (row.of.get(c) || 0) + 1); row.total++; }
      kept.set(before, row); return row;
    }
    const seen = (text, n) => n ? ('\n'.repeat(n) + text).slice(-n) : '';
    return {
      lines, train, test, symbols, follow, seen,
      chances: (text, n) => { const row = follow(seen(text, n)); return symbols.map(c => row.total ? (row.of.get(c) || 0) / row.total : 1 / symbols.length); },
      chance: (text, n, c) => { const row = follow(seen(text, n)); return ((row.of.get(c) || 0) + .01) / (row.total + .01 * symbols.length); }
    };
  });

  // ---- Trained models -------------------------------------------------------
  // A file is the length of its header, the header as JSON, then the numbers: one byte per weight, one scale per row.
  const weights = once(async name => {
    const buf = await get(name + '.bin', 'arrayBuffer'), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), w = {};
    let at = 4 + n;
    for (const [key, shape] of head.tensors) {
      const rows = shape.length > 1 ? shape[0] : 0, cols = shape[shape.length - 1], out = new Float32Array((rows || 1) * cols);
      if (!rows) { out.set(new Float32Array(buf.slice(at, at + 4 * cols))); at += 4 * cols; }
      else { const scale = new Float32Array(buf.slice(at, at + 4 * rows)), q = new Int8Array(buf, at + 4 * rows, rows * cols); for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) out[i * cols + j] = q[i * cols + j] * scale[i]; at += 4 * rows + rows * cols; }
      w[key] = out;
    }
    return { ...head, w };
  });
  const times = (W, x, out, bias) => { const n = x.length, m = out.length; for (let i = 0, k = 0; i < m; i++) { let s = bias ? bias[i] : 0; for (let j = 0; j < n; j++) s += W[k++] * x[j]; out[i] = s; } return out; };
  const softmax = x => { let top = -Infinity, sum = 0; for (const v of x) if (v > top) top = v; const p = new Float32Array(x.length); for (let i = 0; i < x.length; i++) sum += p[i] = Math.exp(x[i] - top); for (let i = 0; i < x.length; i++) p[i] /= sum; return p; };
  const gelu = x => { const z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + .3275911 * z), erf = 1 - t * (.254829592 + t * (-.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-z * z); return x * .5 * (1 + (x < 0 ? -erf : erf)); };

  // Part 3: the last few letters, each with its coordinates, one layer of tanh, scores.
  function mlp(m) {
    const { memory: T, width: E, hidden: H, symbols } = m, V = symbols.length, number = new Map(symbols.map((c, i) => [c, i]));
    return { ...m, number, run(text) {
      const ids = [...('\n'.repeat(T) + text).slice(-T)].map(c => number.get(c) ?? 0), x = new Float32Array(T * E); ids.forEach((id, t) => { for (let e = 0; e < E; e++) x[t * E + e] = m.w.place[id * E + e]; });
      const h = times(m.w.W1, x, new Float32Array(H), m.w.b1).map(Math.tanh); return { ids, x, h, p: softmax(times(m.w.W2, h, new Float32Array(V), m.w.b2)) };
    } };
  }

  // Parts 4 to 6: a GPT that reads one symbol at a time and keeps what it needs of the ones before.
  function gpt(m) {
    const { width: D, heads: H, layers: N, memory: T, vocab: V, w } = m, S = D / H, Ks = [], Vs = []; for (let l = 0; l < N; l++) { Ks.push(new Float32Array(T * D)); Vs.push(new Float32Array(T * D)); }
    const norm = (x, g, b) => { let a = 0, v = 0; for (const t of x) a += t; a /= D; for (const t of x) v += (t - a) ** 2; const k = 1 / Math.sqrt(v / D + 1e-5), o = new Float32Array(D); for (let i = 0; i < D; i++) o[i] = (x[i] - a) * k * g[i] + b[i]; return o; };
    const q = new Float32Array(D), y = new Float32Array(D), o = new Float32Array(D), wide = new Float32Array(4 * D);
    let past = [];
    function step(id, looks) {
      const t = past.length, x = new Float32Array(D); for (let i = 0; i < D; i++) x[i] = w['symbol.weight'][id * D + i] + w['place.weight'][t * D + i];
      for (let l = 0; l < N; l++) {
        const b = `blocks.${l}.`, a = norm(x, w[b + 'norm1.weight'], w[b + 'norm1.bias']), keys = Ks[l], values = Vs[l];
        times(w[b + 'look.query.weight'], a, q); times(w[b + 'look.key.weight'], a, keys.subarray(t * D, t * D + D)); times(w[b + 'look.value.weight'], a, values.subarray(t * D, t * D + D)); y.fill(0);
        for (let h = 0; h < H; h++) {
          const s = new Float32Array(t + 1), from = h * S; for (let i = 0; i <= t; i++) { let d = 0; for (let j = 0, k = i * D + from; j < S; j++) d += q[from + j] * keys[k + j]; s[i] = d / Math.sqrt(S); }
          const p = softmax(s); for (let i = 0; i <= t; i++) for (let j = 0, k = i * D + from; j < S; j++) y[from + j] += p[i] * values[k + j]; if (looks) looks[l][h].push(p);
        }
        times(w[b + 'look.mix.weight'], y, o, w[b + 'look.mix.bias']); for (let i = 0; i < D; i++) x[i] += o[i];
        const c = norm(x, w[b + 'norm2.weight'], w[b + 'norm2.bias']); times(w[b + 'think.0.weight'], c, wide, w[b + 'think.0.bias']); for (let i = 0; i < 4 * D; i++) wide[i] = gelu(wide[i]);
        times(w[b + 'think.2.weight'], wide, o, w[b + 'think.2.bias']); for (let i = 0; i < D; i++) x[i] += o[i];
      }
      past.push(id); return times(w['scores.weight'], norm(x, w['norm.weight'], w['norm.bias']), new Float32Array(V), w['scores.bias']);
    }
    let asked = [], last = null;
    return { ...m,
      // The scores of whatever follows these numbers. Only the new ones are read. When the memory is full it keeps the last half.
      scores(ids) {
        if (last && ids.length === asked.length && ids.every((v, i) => v === asked[i])) return last;
        const grown = ids.length > asked.length && asked.every((v, i) => v === ids[i]) && past.length + ids.length - asked.length <= T; let rest = grown ? ids.slice(asked.length) : ids;
        if (!grown) { past = []; if (rest.length > T) rest = rest.slice(-(T >> 1)); }
        for (const id of rest) last = step(id); asked = ids.slice(); return last;
      },
      looks(ids) { past = []; asked = []; last = null; const out = Array.from({ length: N }, () => Array.from({ length: H }, () => [])); ids.slice(0, T).forEach(id => step(id, out)); past = []; return out; }
    };
  }
  const heat = (scores, t) => softmax(t === 1 ? scores : scores.map(v => v / Math.max(t, .01)));

  // ---- Pieces (parts 5 and 6) -----------------------------------------------
  // The list of merges, oldest first, turns text into numbers the way the program in part 5 does.
  function pieces(m) {
    const names = [...m.symbols], rank = new Map(); m.merges.forEach(([a, b], i) => { rank.set(a * 65536 + b, i); names.push(names[a] + names[b]); });
    const number = new Map(m.symbols.map((c, i) => [c, i]));
    return { names, encode(text, limit = m.merges.length) {
      const ids = [...text].map(c => number.get(c)).filter(v => v !== undefined);
      for (;;) { let best = limit, at = 0; for (let i = 0; i + 1 < ids.length; i++) { const r = rank.get(ids[i] * 65536 + ids[i + 1]); if (r !== undefined && r < best) best = r; } if (best >= limit) return ids;
        const [a, b] = m.merges[best]; for (at = 0; at + 1 < ids.length; at++) if (ids[at] === a && ids[at + 1] === b) ids.splice(at, 2, m.symbols.length + best); }
    } };
  }

  // ---- The writing machine --------------------------------------------------
  // next(text) gives [symbol, chance] for every symbol. see(text) is how many of the last letters it used.
  function writer(body, { start = '', seed = 1, stop = 400, say, next, see, tools = [], more = [], inside, prompt, allowed = () => true, columns = 14, unit = L('letter', '字母'), ready }) {
    const voice = K.speaker(), page = el('p', { class: 'zr-page', 'aria-live': 'off' }), bars = el('div', { class: 'zr-bars', role: 'group', 'aria-label': L('What may come next. Press one to choose it yourself.', '接下来可能出现什么。点一个就由你来选。') });
    const more1 = L('Next ' + unit, '下一个' + unit), go = button(more1, () => { halt(); one(); }, 'q-go'), run = button(L('Keep writing', '一直写'), () => timer ? halt() : flow()), clear = button(L('Start again', '重新开始'), () => { halt(); text = start; paint(); });
    if (prompt) { const own = el('input', { type: 'text', class: 'z1-input', maxlength: 80, 'aria-label': prompt, placeholder: prompt, autocomplete: 'off', spellcheck: 'false' }); own.addEventListener('input', () => { halt(); text = start = [...own.value].filter(allowed).join(''); paint(); }); own.addEventListener('keydown', e => { if (e.key === 'Enter' && text) { own.blur(); flow(); } }); tools = [...tools, own]; }
    body.append(page, ...(inside ? [inside] : []), bars, bar(go, run, clear, ...tools), voice.say, voice.heard, ...more);
    let text = start, rand = dice(seed), timer = 0, shown = [], width = 0;
    const halt = () => { clearTimeout(timer); timer = 0; run.textContent = L('Keep writing', '一直写'); };
    const flow = () => { run.textContent = L('Stop', '停'); let left = 160; const tick = () => { one(); if (--left && timer && !over()) timer = setTimeout(tick, K.still.matches ? 0 : 45); else halt(); }; timer = setTimeout(tick, 0); };
    const over = () => text.endsWith('\n') || text.length >= stop;
    function one() { if (over()) { text = start; paint(); return; } const list = next(text); text += list[roll(list.map(p => p[1]), rand())][0]; paint(); }
    function pick(c) { halt(); if (over()) text = start; text += c; paint(); }
    function paint() {
      const n = Math.min(text.length, see(text)), done = over(), cut = text.endsWith('\n') ? text.slice(0, -1) : text;
      page.replaceChildren(cut.slice(0, cut.length - n), el('mark', {}, cut.slice(cut.length - n)), done ? '' : el('i', { class: 'zr-caret' }));
      go.textContent = done ? L('New paragraph', '另起一段') : more1; run.disabled = done;
      bars.classList.toggle('done', done); if (done) { voice.set(text.endsWith('\n') ? L('It decided the paragraph was over.', '它觉得这一段写完了。') : L('That is enough for now.', '先写到这里。')); return; }
      const list = next(text).slice().sort((a, b) => b[1] - a[1]), fit = Math.min(columns, Math.max(8, Math.floor((width || 660) / 42))); shown = list.slice(0, fit); const top = Math.max(shown[0][1], .05);
      shown.forEach(([c, p], i) => {
        let b = bars.children[i]; if (!b) { b = el('button', { type: 'button' }, el('span', { class: 'zr-p' }), el('i'), el('span', { class: 'zr-c' })); b.addEventListener('click', () => pick(shown[i][0])); bars.append(b); }
        b.hidden = false; b.children[0].textContent = pct(p); b.children[1].style.height = Math.max(1, p / top * 84) + 'px'; b.children[2].textContent = named(c); b.classList.toggle('name', c === ' ' || c === '\n' || c.length > 2); b.setAttribute('aria-label', `${named(c)}, ${pct(p)}`);
      });
      for (let i = shown.length; i < bars.children.length; i++) bars.children[i].hidden = true;
      voice.set(say(text, list));
    }
    new ResizeObserver(() => { const w = Math.round(body.clientWidth); if (w && w !== width) { width = w; paint(); } }).observe(body);
    paint(); if (ready) ready();
    return { set(o) { halt(); if (o.text !== undefined) text = o.text; if (o.start !== undefined) text = start = o.start; paint(); if (o.write) flow(); }, paint, halt };
  }

  // ---- The ladder -----------------------------------------------------------
  // Every model of the series on the same exam: 178 paragraphs that none of them saw. Numbers and samples are printed by the programs.
  const rungs = once(() => get('ladder.json', 'json'));
  // Rows with a name, a bar and a number. Press one to read about it. Each is { id, name, zh, bits, say, sayzh, sample, kind }.
  function rows(body, list, { label, top = 6.5, digits = 2, first }) {
    const voice = K.speaker(), sample = el('blockquote', { class: 'zr-sample', lang: 'en' }), host = el('div', { class: 'zr-rungs', role: 'group', 'aria-label': label });
    const all = list.map(r => { const b = el('button', { type: 'button', click: () => pick(r.id) }, el('span', { class: 'zr-name' }, L(r.name, r.zh)), el('span', { class: 'zr-track' }, el('i', { style: `width:${Math.min(100, r.bits / top * 100)}%` })), el('b', {}, r.bits.toFixed(digits))); if (r.kind) b.classList.add(r.kind); host.append(b); return [r, b]; });
    body.append(el('p', { class: 'q-label' }, label), host, voice.say, voice.heard, sample);
    function pick(id) { for (const [r, b] of all) { b.setAttribute('aria-pressed', r.id === id); if (r.id === id) { voice.set(L(r.say, r.sayzh)); sample.textContent = r.sample; sample.hidden = !r.sample; } } }
    pick(first || list[0].id); return o => pick(o.id);
  }
  const ladder = (body, list, now) => rows(body, list.map(r => ({ ...r, kind: r.part === now ? 'now' : r.part ? '' : 'ref' })), { first: (list.filter(r => r.part === now).pop() || list[list.length - 1]).id,
    label: L('Yes-or-no questions per letter on paragraphs it has never seen. Shorter is better.', '面对没见过的段落，平均每个字母要问几个是非题。越短越好。') });

  // Start the figures of a part, and the ladder with them.
  function start(make, part) {
    make['zr-ladder'] = (body, d) => ladder(body, d.rungs, part);
    K.start(make, once(async () => { const [text, list] = await Promise.all([corpus(), rungs()]); return { ...text, rungs: list }; }));
  }
  window.ZeroKit = { base, get, rows, once, esc, pct, named, quoted, dice, roll, corpus, weights, mlp, gpt, heat, softmax, pieces, writer, start };
})();
