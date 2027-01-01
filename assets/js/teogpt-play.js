// The seven figures of the TeoGPT post. Numbers come from assets/data/teogpt: play.json (cut from report.json and
// examples.json by _tools/teogpt/play.cjs), examples.json and the anonymous pass marks in teogpt-scenes.js.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), first = $('tp-guess');
  if (!first) return;
  const zh = document.documentElement.lang.startsWith('zh'), t = (en, cn) => zh ? cn : en;
  const ONE = '#0155bf', TWO = '#c2500a', INK = '#282828', FAINT = '#757270', LINE = '#dedcd8', HAIR = '#eeece9', PALE = '#9dbde6', GREY = '#a5a29e';
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const base = first.dataset.src, names = { glm: 'GLM 5.3 Flash', inkling: 'Inkling 2 Small' }, short = { glm: 'GLM', inkling: 'Inkling' }, tint = { glm: TWO, inkling: ONE };
  const kinds = { message: t('Messages', '消息'), request: t('Requests', '请求'), published: t('Blog', '博客'), essay: t('Essays', '随笔'), email: t('Email', '邮件') };
  const get = name => fetch(base + name).then(r => { if (!r.ok) throw new Error(name + ' ' + r.status); return r.json(); });
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const put = (parent, tag, cls, text) => { const e = el(tag, cls, text); parent.append(e); return e; };
  const button = (parent, cls, text, fn) => { const b = put(parent, 'button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
  const num = (x, n = 2) => x.toFixed(n).replace('-', '−'), int = n => n.toLocaleString('en-US'), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const body = fig => fig.querySelector('.tp-body');
  const tabs = (parent, label, entries, pick) => {
    const bar = put(parent, 'div', 'q-tabs'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', label);
    const all = entries.map(([key, text]) => [key, button(bar, '', text, () => pick(key))]);
    return key => all.forEach(([k, b]) => b.setAttribute('aria-pressed', k === key));
  };
  // Draw again whenever the box gets a new width.
  const onWidth = (box, draw) => { let w = 0; new ResizeObserver(() => { const now = Math.round(box.clientWidth); if (now && now !== w) { w = now; draw(w); } }).observe(box); };
  const NS = 'http://www.w3.org/2000/svg';
  const mark = (parent, tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; parent.append(e); return e; };
  const canvasOf = (canvas, h) => {
    const w = canvas.clientWidth, d = Math.min(3, window.devicePixelRatio || 1); if (!w) return null;
    canvas.style.height = h + 'px'; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    const g = canvas.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return { g, w, h };
  };
  const ease = (ms, step) => {
    if (still.matches) { step(1); return () => {}; }
    let frame = 0; const t0 = performance.now();
    const go = now => { const k = clamp((now - t0) / ms, 0, 1); step(1 - (1 - k) ** 3); if (k < 1) frame = requestAnimationFrame(go); };
    frame = requestAnimationFrame(go); return () => cancelAnimationFrame(frame);
  };
  const query = new URLSearchParams(location.search), figures = {};

  // ---- 1: finish my sentence ----------------------------------------------
  // A player puts 90% on each first guess. A right guess costs -log2(.9) bits. A wrong one costs -log2(.1 / others),
  // with the other 10% spread over the other 25 letters, or over 3,499 common characters in Chinese.
  const HIT = -Math.log2(.9), MISS = { en: -Math.log2(.1 / 25), zh: -Math.log2(.1 / 3499) };
  const isLetter = { en: c => /[a-z]/i.test(c), zh: c => /[\u3400-\u9fff]/.test(c) };
  function mountGuess(data) {
    const box = body(first), list = data.sentences;
    box.innerHTML = '';
    const top = put(box, 'div', 'tp-two');
    const left = put(top, 'div', 'tp-notes'); put(left, 'p', 'q-label', t('The notes', '要点')); const notes = put(left, 'p', 'tp-small');
    const right = put(top, 'div', 'tp-mine'); put(right, 'p', 'q-label', t('What I wrote', '我写的')); const text = put(right, 'p', 'tp-prose');
    const say = put(box, 'p', 'q-say'); say.setAttribute('aria-live', 'polite');
    const keys = put(box, 'div', 'tp-keys'), caps = {};
    for (const row of ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']) { const r = put(keys, 'div', ''); for (const c of row) caps[c] = button(r, '', c, () => press(c)); }
    const typed = put(box, 'div', 'tp-type'), input = put(typed, 'input'); input.type = 'text'; input.autocomplete = 'off'; input.setAttribute('autocapitalize', 'off'); input.spellcheck = false;
    input.placeholder = t('Type the next characters in Chinese', '用输入法打出后面的字'); input.setAttribute('aria-label', input.placeholder);
    const scale = put(box, 'div', 'tp-scale'), bar = put(box, 'div', 'q-bar');
    const show = button(bar, 'q-btn', t('Show me', '直接看答案'), () => finish(true)), next = button(bar, 'q-btn', t('Another sentence', '换一句'), () => load((at + 1) % order.length));
    const order = [...list.keys()].sort((a, b) => (list[a].lang !== (zh ? 'zh' : 'en')) - (list[b].lang !== (zh ? 'zh' : 'en')) || a - b);
    let at = 0, item, chars, slots, pos, cost, seen, hits, tries, over;

    function load(i) {
      at = i; item = list[order[i]]; chars = [...item.hidden]; pos = cost = seen = hits = tries = 0; over = false;
      notes.textContent = item.notes; notes.lang = text.lang = item.lang;
      text.replaceChildren(item.before); slots = [];
      let word = null;
      for (const c of chars) {
        if (c === ' ') { text.append(' '); slots.push(null); word = null; continue; }
        if (!word) { word = el('span', 'tp-word'); text.append(word); }
        const s = put(word, 'span', isLetter[item.lang](c) ? 'tp-slot' : '', isLetter[item.lang](c) ? '\u00a0' : c); slots.push(s);
        if (item.lang === 'zh') word = null;
      }
      keys.hidden = item.lang !== 'en'; typed.hidden = item.lang !== 'zh'; input.value = ''; show.disabled = false; next.className = 'q-btn';
      say.textContent = item.lang === 'zh' ? t('What did I write next? One guess per character.', '后面我写了什么？每个字只能猜一次。') : t('What did I write next? One guess per letter.', '后面我写了什么？每个字母只能猜一次。');
      skip(); draw();
    }
    function skip() {
      while (pos < chars.length && !isLetter[item.lang](chars[pos])) { pos++; seen++; }
      slots.forEach((s, i) => s && s.classList.toggle('tp-now', i === pos && !over));
      if (pos >= chars.length && !over) finish(false);
    }
    function press(c) {
      if (over || !isLetter[item.lang](c)) return;
      const want = chars[pos], ok = c.toLowerCase() === want.toLowerCase(), s = slots[pos];
      tries++; seen++; hits += ok; cost += ok ? HIT : MISS[item.lang];
      s.textContent = want; s.classList.add(ok ? 'tp-hit' : 'tp-miss');
      if (caps[c]) { caps[c].classList.remove('tp-hit', 'tp-miss'); void caps[c].offsetWidth; caps[c].classList.add(ok ? 'tp-hit' : 'tp-miss'); }
      say.textContent = ok ? t(`${hits} of ${tries} right first time.`, `猜了 ${tries} 次，对了 ${hits} 次。`) : t(`I wrote “${want}”. ${hits} of ${tries} right first time.`, `我写的是“${want}”。猜了 ${tries} 次，对了 ${hits} 次。`);
      pos++; skip(); draw();
    }
    function finish(gaveUp) {
      over = true; show.disabled = true; next.className = 'q-go'; input.blur();
      if (gaveUp) { slots.forEach((s, i) => { if (s && i >= pos) { s.textContent = chars[i]; s.classList.remove('tp-now'); } }); say.textContent = t('That’s what I wrote. Try another one yourself.', '这就是我写的。换一句自己试试。'); return; }
      const you = cost / seen, [a, b] = item.glm, got = t(`${hits} of ${tries} right first time. `, `猜了 ${tries} 次，对了 ${hits} 次。`);
      say.textContent = got + (you < b ? t('You were less surprised by me than the trained model was.', '你比训练后的模型更不容易被我意外到。')
        : you < a ? t('You beat the model it started as. Training moved it past you.', '你赢过了训练前的它，训练之后它又超过了你。')
        : t('Even before training, the model was less surprised by me than you were.', '还没训练的时候，它就比你更不容易被我意外到。'));
    }
    function draw() {
      const you = seen && tries ? cost / seen : null, [a, b] = item.glm, max = item.lang === 'zh' ? 4 : 1.5, x = v => clamp(v / max, 0, 1) * 100 + '%';
      if (!scale.firstChild) {
        put(scale, 'p', 'q-label', ''); const track = put(scale, 'div', 'tp-track');
        for (const k of ['a', 'b', 'you']) { const m = put(track, 'span', 'tp-mark tp-' + k); put(m, 'i'); put(m, 'span'); }
      }
      scale.firstChild.textContent = item.lang === 'zh' ? t('Surprise, in bits per character. Lower is better.', '意外程度，单位是每个字多少比特。越低越好。') : t('Surprise, in bits per letter. Lower is better.', '意外程度，单位是每个字母多少比特。越低越好。');
      const set = (k, v, text) => { const m = scale.querySelector('.tp-' + k); m.hidden = v === null; if (v !== null) { m.style.left = x(v); m.lastChild.textContent = text; } };
      set('a', a, t('GLM before ', 'GLM 训练前 ') + num(a)); set('b', b, t('after ', '训练后 ') + num(b)); set('you', you, you === null ? '' : t('you ', '你 ') + num(you));
    }
    // Chinese comes through an input method, so wait until a word is settled before reading it.
    let composing = false;
    const take = () => { for (const c of input.value) { if (over) break; press(c); } input.value = ''; };
    input.addEventListener('compositionstart', () => { composing = true; });
    input.addEventListener('compositionend', () => { composing = false; setTimeout(take, 0); });
    input.addEventListener('input', () => { if (!composing) take(); });
    let near = false; new IntersectionObserver(s => { near = s.some(e => e.isIntersecting); }, { rootMargin: '-25% 0px' }).observe(box);
    document.addEventListener('keydown', e => {
      if (!near || keys.hidden || e.ctrlKey || e.metaKey || e.altKey || !/^[a-z]$/i.test(e.key)) return;
      const f = document.activeElement; if (f && f !== document.body && !keys.contains(f)) return;
      e.preventDefault(); press(e.key.toLowerCase());
    });
    load(0);
    return { go: d => load(order.indexOf(d.item)) };
  }

  // ---- 2: what it learned from --------------------------------------------
  function mountDiet(fig, data) {
    const box = body(fig), N = data.train.all.rows, parts = ['group', 'message', 'request', 'published', 'essay', 'email'];
    const color = { group: ONE, message: PALE, request: '#8a8783', published: TWO, essay: '#e0a884', email: INK };
    const share = {
      rows: parts.map(k => k === 'group' ? data.oneGroup : k === 'message' ? data.train.message.rows - data.oneGroup : data.train[k].rows),
      bytes: parts.map(k => k === 'group' ? 0 : data.train[k].bytes), score: parts.map(k => k === 'group' ? 0 : 1),
    };
    const words = {
      rows: t(`One group of messages made ${int(data.oneGroup)} of the ${int(N)} examples. Each dot is one.`, `${int(N)} 条样本里，有 ${int(data.oneGroup)} 条来自同一组消息。一个点是一条样本。`),
      bytes: t(`By length the blog catches up: ${Math.round(data.train.published.bytes / data.train.all.bytes * 100)}% of the text, from ${Math.round(data.train.published.rows / N * 100)}% of the examples.`, `按篇幅算，博客就追上来了：样本只占 ${Math.round(data.train.published.rows / N * 100)}%，文字占了 ${Math.round(data.train.published.bytes / data.train.all.bytes * 100)}%。`),
      score: t('In my average score, each kind counts for a fifth, so the chat can’t drown out the rest.', '算平均分时，每一类各占五分之一，免得聊天消息盖过其他类。'),
    };
    const set = tabs(box, t('Count by', '按什么算'), [['rows', t('Examples', '条数')], ['bytes', t('Length', '篇幅')], ['score', t('Score', '评分')]], k => show(k));
    const say = put(box, 'p', 'q-say'), canvas = put(box, 'canvas'); canvas.setAttribute('role', 'img');
    const foot = put(box, 'div', 'tp-feet'), cells = ['message', 'request', 'published', 'essay', 'email'].map(k => { const c = put(foot, 'div'); c.style.setProperty('--c', k === 'message' ? ONE : color[k]); put(c, 'b'); put(c, 'span', '', kinds[k]); return [k, c.firstChild]; });
    let mode = 'rows', now = null, stop = () => {};
    const edges = k => { const s = share[k], all = s.reduce((a, b) => a + b, 0); let run = 0; return s.map(v => (run += v) / all * N); };
    function paint() {
      const w = canvas.clientWidth; if (!w) return;
      const gap = w < 500 ? 5.2 : 6.6, rows = w < 500 ? 88 : 50, cols = Math.ceil(N / rows), dx = w / cols, s = canvasOf(canvas, rows * gap), g = s.g, r = Math.min(dx, gap) * .36;
      let p = 0;
      for (let k = 0; k < parts.length; k++) {
        g.fillStyle = color[parts[k]]; g.beginPath();
        for (; p < Math.round(now[k]); p++) { const x = (Math.floor(p / rows) + .5) * dx, y = (p % rows + .5) * gap; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
        g.fill();
      }
    }
    function show(k) {
      mode = k; set(k); say.textContent = words[k]; canvas.setAttribute('aria-label', words[k]);
      const from = now || edges(k), to = edges(k); stop(); stop = ease(600, q => { now = from.map((v, i) => v + (to[i] - v) * q); paint(); });
      const all = share[k].reduce((a, b) => a + b, 0);
      for (const [key, node] of cells) { const i = parts.indexOf(key), v = (share[k][i] + (key === 'message' ? share[k][0] : 0)) / all * 100; node.textContent = num(v, v < 10 ? 1 : 0) + '%'; }
    }
    onWidth(canvas, () => { if (now) paint(); });
    show('rows');
    const more = put(box, 'details', 'q-more'); put(more, 'summary', '', t('Read 24 of the examples', '看看其中 24 条样本'));
    more.addEventListener('toggle', async () => {
      if (!more.open || more.dataset.on) return; more.dataset.on = '1';
      try { pairs(more, (await examples()).training, 'train', zh ? 1 : 20); } catch (e) { console.error(e); delete more.dataset.on; more.open = false; }
    });
    const asked = Number(query.get('train')); if (asked) more.open = true;
    return { go: show };
  }
  let loading = null;
  const examples = () => loading || (loading = get('examples.json').catch(e => { loading = null; throw e; }));
  const sourceLink = row => {
    const a = el('a', '', row.title); a.lang = row.lang;
    a.href = new URL('../../../' + (row.lang === 'zh' ? 'zh/' : '') + row.slug.slice(0, 10).replaceAll('-', '/') + '/' + row.slug.slice(11) + '.html', new URL(base, location.href)).href; return a;
  };
  function pairs(box, rows, param, start) {
    const two = put(box, 'div', 'tp-two'), make = label => { const d = put(two, 'div'); put(d, 'p', 'q-label', label); return put(d, 'p', 'tp-small'); };
    const a = make(t('The model was given', '给模型的')), b = make(t('and learned to answer', '要它学会回答的')), foot = put(box, 'div', 'q-bar');
    let i = Math.max(0, Number(query.get(param)) - 1) || start;
    const show = d => { i = (i + d + rows.length) % rows.length; const r = rows[i]; a.textContent = r.prompt; b.textContent = r.target; a.lang = b.lang = r.lang; where.textContent = `${i + 1} / ${rows.length}`; from.replaceChildren(t('From ', '出自'), sourceLink(r)); };
    const back = button(foot, 'q-btn', '←', () => show(-1)), where = put(foot, 'span', 'q-label'), on = button(foot, 'q-btn', '→', () => show(1)), from = put(foot, 'span', 'q-label');
    back.setAttribute('aria-label', t('Previous example', '上一条')); on.setAttribute('aria-label', t('Next example', '下一条')); show(0);
  }

  // ---- 3: every public answer, before and after ---------------------------
  function mountPoints(fig, data) {
    const box = body(fig), rows = data.validation.concat(data.other), MAX = 1.1;
    const what = { paragraph: t('Paragraph', '段落'), captions: t('Captions', '图注'), labels: t('Labels', '界面标签'), translate: t('Translation', '翻译') };
    const top = put(box, 'div', 'q-bar'); let model = 'glm', at = clamp(Number(query.get('validation')) - 1, -1, rows.length - 1); if (at < 0) at = zh ? 1 : 92;
    const set = tabs(top, t('Model', '模型'), Object.entries(names), k => { model = k; set(k); move(); read(); });
    const grid = put(box, 'div', 'tp-read'), plot = put(grid, 'div', 'tp-plot'), pane = put(grid, 'div', 'tp-pane');
    const svg = mark(plot, 'svg', { role: 'application', tabindex: 0, 'aria-label': t('212 answers, scored before and after training. Arrow keys step through them.', '212 条答案训练前后的得分。用方向键逐条查看。') });
    let size = 0, X, Y, dots = [], ring, order = [];
    function build(w) {
      size = Math.min(w, 430); const l = 34, b = 40, r = size - 8, top = 10;
      X = v => l + v / MAX * (r - l); Y = v => size - b - v / MAX * (size - b - top);
      svg.replaceChildren(); svg.setAttribute('width', size); svg.setAttribute('height', size); svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
      for (const v of [0, .5, 1]) { mark(svg, 'path', { d: `M${X(0)} ${Y(v)}H${r}`, stroke: v ? HAIR : LINE }); mark(svg, 'text', { x: l - 8, y: Y(v) + 4, 'text-anchor': 'end' }, v); if (v) mark(svg, 'text', { x: X(v), y: size - b + 18, 'text-anchor': 'middle' }, v); }
      mark(svg, 'path', { d: `M${X(0)} ${Y(0)}L${X(MAX)} ${Y(MAX)}`, stroke: GREY });
      const a = -Math.atan2(Y(0) - Y(1), X(1) - X(0)) * 180 / Math.PI; mark(svg, 'text', { transform: `translate(${X(.78)} ${Y(.78) - 7}) rotate(${a})`, 'text-anchor': 'middle' }, t('no change', '没有变化'));
      mark(svg, 'text', { x: r, y: size - 6, 'text-anchor': 'end' }, t('Surprise before training →', '训练前的意外程度 →')); mark(svg, 'text', { x: l, y: top, 'text-anchor': 'start' }, t('↑ After', '↑ 训练后'));
      dots = rows.map(() => mark(svg, 'circle', { r: 4 })); ring = mark(svg, 'circle', { r: 8, fill: 'none', stroke: INK, 'stroke-width': 1.5 });
      move();
    }
    function move() {
      rows.forEach((q, i) => { const [a, b] = q.scores[model]; dots[i].style.transform = `translate(${X(a)}px,${Y(b)}px)`; dots[i].setAttribute('fill', b > a ? TWO : ONE); dots[i].setAttribute('fill-opacity', b > a ? 1 : .42); });
      const [a, b] = rows[at].scores[model]; ring.style.transform = `translate(${X(a)}px,${Y(b)}px)`;
      order = [...rows.keys()].sort((i, j) => rows[i].scores[model][0] - rows[j].scores[model][0]);
    }
    function read() {
      const q = rows[at], [a, b] = q.scores[model], better = rows.filter(r => r.scores[model][1] < r.scores[model][0]).length;
      say.textContent = t(`${better} of 212 answers surprised ${short[model]} less after training.`, `212 条答案里，有 ${better} 条在训练后让 ${short[model]} 更好猜了。`);
      pane.replaceChildren();
      const line = put(pane, 'p', 'tp-score'); put(line, 'span', 'q-num', num(a)); line.append(' → '); put(line, 'span', 'q-num', num(b)).style.color = b > a ? TWO : ONE; put(line, 'span', 'q-label', t('bits per byte', '比特/字节'));
      put(pane, 'p', 'q-label', t('The notes', '要点')); const n = put(pane, 'p', 'tp-small tp-clip', q.prompt.split('\n\n').slice(1).join('\n\n') || q.prompt); n.lang = q.task === 'paragraph' ? q.lang : 'en';
      put(pane, 'p', 'q-label', t('What I wrote', '我写的')); const m = put(pane, 'p', 'tp-small tp-clip tp-dark', q.target); m.lang = q.lang;
      const f = put(pane, 'p', 'q-label'); f.append(what[q.task] + t(' from ', '，出自'), sourceLink(q));
    }
    const say = el('p', 'q-say'); say.setAttribute('aria-live', 'polite'); grid.before(say);
    const pick = i => { at = i; move(); read(); };
    svg.addEventListener('click', e => {
      const r = svg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = 0, d = 1e9;
      rows.forEach((q, i) => { const [a, b] = q.scores[model], k = (X(a) - x) ** 2 + (Y(b) - y) ** 2; if (k < d) { d = k; best = i; } }); pick(best);
    });
    svg.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); pick(order[(order.indexOf(at) + d + order.length) % order.length]); });
    set(model); onWidth(plot, build); build(plot.clientWidth || 343); read();
    return { go(d) { model = d.model || model; set(model); if (d.worse) at = rows.findIndex(q => q.scores[model][1] > q.scores[model][0]); else if (d.at !== undefined) at = d.at; move(); read(); } };
  }

  // ---- 4: most of it came early -------------------------------------------
  function mountEarly(fig, data) {
    const box = body(fig), runs = data.runs, top = put(box, 'div', 'q-bar'); let by = 'step', at = 36, mix = 0, stop = () => {};
    const set = tabs(top, t('Measure training in', '横轴'), [['step', t('Updates', '更新次数')], ['hour', t('Hours', '小时')]], k => turn(k));
    const say = put(box, 'p', 'q-say'), plot = put(box, 'div', 'tp-plot'), svg = mark(plot, 'svg', { role: 'img', 'aria-label': t('Surprise on 128 of my answers during training', '训练过程中，模型在我 128 条答案上的意外程度') });
    const bar = put(box, 'label', 'q-slide'); bar.append(el('span', '', t('Stop at', '停在'))); const input = put(bar, 'input'), out = put(bar, 'b'); input.type = 'range'; input.min = 0; input.max = 709; input.value = at;
    const between = (pts, s, k) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < s) i++; const [a, b] = [pts[i - 1], pts[i]]; return a[k] + (b[k] - a[k]) * (s - a[0]) / (b[0] - a[0]); };
    let W = 0;
    const H = () => W < 500 ? 300 : 320;
    function draw() {
      if (!W) return; const h = H(), l = 34, r = W - 8, b = h - 34, y0 = 12, y = v => b - v / .7 * (b - y0), x = (s, hour) => l + (s / 709 * (1 - mix) + hour / 37 * mix) * (r - l);
      svg.setAttribute('width', W); svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${W} ${h}`); svg.replaceChildren();
      for (const v of [0, .2, .4, .6]) { mark(svg, 'path', { d: `M${l} ${y(v)}H${r}`, stroke: v ? HAIR : LINE }); mark(svg, 'text', { x: l - 8, y: y(v) + 4, 'text-anchor': 'end' }, v); }
      const ticks = by === 'step' ? [0, 200, 400, 600] : [0, 10, 20, 30]; ticks.forEach(v => { const px = l + v / (by === 'step' ? 709 : 37) * (r - l); mark(svg, 'text', { x: px, y: b + 20, 'text-anchor': v ? 'middle' : 'start' }, v !== ticks[3] ? v : by === 'step' ? t(v + ' updates', v + ' 次更新') : t(v + ' hours', v + ' 小时')); });
      for (const m of ['inkling', 'glm']) {
        const pts = runs[m].at, path = (from, to) => { const p = pts.filter(q => q[0] >= from && q[0] <= to).map(q => [q[0], q[1], q[2]]); const e = s => [s, between(pts, s, 1), between(pts, s, 2)]; if (from > 0) p.unshift(e(from)); if (to < 709) p.push(e(to)); return 'M' + p.map(q => `${x(q[0], q[2])} ${y(q[1])}`).join('L'); };
        mark(svg, 'path', { d: path(0, 709), fill: 'none', stroke: m === 'glm' ? '#f0c4a6' : '#b9d0ec', 'stroke-width': 2 });
        if (at > 0) mark(svg, 'path', { d: path(0, at), fill: 'none', stroke: tint[m], 'stroke-width': 2, 'stroke-linejoin': 'round' });
        for (const q of pts) mark(svg, 'circle', { cx: x(q[0], q[2]), cy: y(q[1]), r: 2.5, fill: q[0] <= at ? tint[m] : '#fff', stroke: q[0] <= at ? tint[m] : m === 'glm' ? '#f0c4a6' : '#b9d0ec' });
        const s = at, px = x(s, between(pts, s, 2)), py = y(between(pts, s, 1)); mark(svg, 'circle', { cx: px, cy: py, r: 6, fill: tint[m], stroke: '#fff', 'stroke-width': 2 });
        const e = pts[pts.length - 1], ex = x(709, e[2]); mark(svg, 'text', { x: clamp(ex, l + 96, r), y: y(e[1]) + (m === 'glm' ? -12 : 22), 'text-anchor': 'end', style: `fill:${tint[m]}` }, names[m]);
      }
    }
    function read() {
      const part = m => { const p = runs[m].at, e = p[p.length - 1]; return clamp((p[0][1] - between(p, at, 1)) / (p[0][1] - e[1]), 0, 9) * 100; }, left = m => runs[m].end - Math.min(runs[m].end, between(runs[m].at, at, 2));
      const g = Math.round(part('glm')), i = Math.round(part('inkling')); out.textContent = at; input.setAttribute('aria-valuetext', t(`Update ${at}`, `第 ${at} 次更新`));
      say.textContent = at === 0 ? t('Nothing learned yet. Drag to the right.', '还什么都没学。往右拖。')
        : at === 709 ? t(`All 709 updates took ${num(runs.glm.end, 0)} hours with GLM and ${num(runs.inkling.end, 0)} with Inkling.`, `709 次更新全部跑完，GLM 用了 ${num(runs.glm.end, 0)} 小时，Inkling 用了 ${num(runs.inkling.end, 0)} 小时。`)
        : by === 'step' ? t(`By update ${at} of 709, GLM has made ${g}% of its improvement and Inkling ${i}%.`, `到第 ${at} 次更新（共 709 次），GLM 已经取得全部进步的 ${g}%，Inkling 是 ${i}%。`)
        : t(`Stopping at update ${at} would save ${num(left('glm'), 0)} hours with GLM and ${num(left('inkling'), 0)} with Inkling.`, `停在第 ${at} 次更新，GLM 能省下 ${num(left('glm'), 0)} 小时，Inkling 能省下 ${num(left('inkling'), 0)} 小时。`);
    }
    function turn(k) { by = k; set(k); read(); const from = mix, to = k === 'hour' ? 1 : 0; stop(); stop = ease(600, q => { mix = from + (to - from) * q; draw(); }); }
    input.oninput = () => { at = +input.value; read(); draw(); };
    onWidth(plot, w => { W = w; draw(); }); set(by); read();
    return { go(d) { if (d.at !== undefined) { at = d.at; input.value = at; } turn(d.by || by); } };
  }

  // ---- 5: one draft, five times -------------------------------------------
  const split = s => s.match(/[\u3400-\u9fff]|[a-zA-Z]+(?:['’][a-zA-Z]+)*|\d+(?:[:.]\d+)*|\n|\s+|./gu) || [];
  // Longest common subsequence of two word lists: for each word in b, the index of its partner in a.
  function align(a, b) {
    const s = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1)), same = new Map();
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) s[i][j] = a[i] === b[j] ? s[i + 1][j + 1] + 1 : Math.max(s[i + 1][j], s[i][j + 1]);
    for (let i = 0, j = 0; i < a.length && j < b.length;) { if (a[i] === b[j]) same.set(j++, i++); else if (s[i + 1][j] >= s[i][j + 1]) i++; else j++; }
    return same;
  }
  // What I noticed, by story, model and draft. Other drafts get a count of their new words.
  const face = t('“Keep a straight face” was about the tone. It went into the story.', '“板着脸”说的是语气，它却写进了故事里。'), one = t('“一句话” means “one sentence”. That was my limit, and it sent that to my friend too.', '“一句话”是我给的长度限制，它把这三个字也发给了朋友。');
  const remark = {
    lunch: { glm: { 2: t('Who spends the 47 minutes here?', '这里的 47 分钟是谁花掉的？'), 3: t('Now it’s the spreadsheet that takes 47 minutes.', '现在，花掉 47 分钟的成了表格。'), 4: t('And the 47 minutes are mine again.', '那 47 分钟又回到了我头上。') }, inkling: { 4: t('Inkling gave me the 47 minutes all five times.', '五次里，Inkling 每次都把那 47 分钟算在我头上。') } },
    flight: { glm: { 1: face, 3: t('Now it tells the reader to keep a straight face.', '现在它让读者板着脸。') }, inkling: { 1: face, 3: t('“Straight face.” gets a sentence of its own.', '“Straight face.” 自己成了一句。'), 4: t('It gives me two lines of dialogue I never wrote.', '它替我编了两句台词。') } },
    cake: { glm: { 3: t('I asked for two short lines. It describes them instead.', '我要两行短句，它却写了一句对这两行的描述。') }, inkling: { 2: t('I asked for two lines and got three.', '我要两行，它给了三行。'), 4: t('“Two short lines” was the instruction, and it’s all on one line.', '“Two short lines”是我的要求，而它只写了一行。') } },
    ice: { glm: { 2: t('The ice cube has become a photo of an ice cube.', '冰块变成了冰块的照片。') }, inkling: { 0: t('Apparently I had a conversation with the ice cube.', '看来我还跟冰块聊过天。'), 4: t('The conversation is gone. The unknown artist and the one-minute loan are still there.', '聊天没了，佚名的作者和一分钟的借期还在。') } },
    wifi: { glm: { 2: one }, inkling: { 1: t('This one swears. I didn’t ask for that.', '这一稿带了粗口，我可没要求。'), 2: one, 3: one, 4: one } },
  };
  function mountWords(fig, data) {
    const box = body(fig), rows = data.drafts, chips = put(box, 'div', 'tp-chips'), choose = put(chips, 'select', 'q-pick'); choose.setAttribute('aria-label', t('Story', '故事'));
    const label = { lunch: t('Lunch spreadsheet', '午餐表格'), flight: t('Paper airplane', '纸飞机'), cake: t('Apology cake', '道歉蛋糕'), ice: t('Ice cube', '冰块'), wifi: t('Wi-Fi', '无线网') };
    const open = rows.filter(r => label[r.key]), rest = rows.filter(r => !label[r.key]), setStory = tabs(chips, t('Story', '故事'), ['lunch', 'flight', 'cake', 'ice', 'wifi'].filter(k => open.some(r => r.key === k)).map(k => [k, label[k]]), k => story(k));
    choose.add(new Option(t('37 more prompts…', '另外 37 个提示词…'), ''));
    const kind = { greedy: t('most likely words', '取最可能的词'), cool: t('low randomness', '低随机'), nucleus: t('some randomness', '有些随机'), open: t('full randomness', '全随机') };
    for (const r of rest) choose.add(new Option(`${r.title} · ${kind[r.decoder] || r.decoder}${r.format === 'bullets' ? t(' · from bullets', ' · 分点要点') : ''}`, r.key)); chips.append(choose);
    choose.onchange = () => { if (choose.value) story(choose.value); };
    const brief = put(box, 'details', 'q-more tp-brief'); put(brief, 'summary', '', t('What I asked for', '我的要求')); const ask = put(brief, 'p', 'tp-small');
    const page = put(box, 'div', 'tp-page'), text = put(page, 'p', 'tp-draft'), say = put(box, 'p', 'q-say'); page.setAttribute('aria-live', 'polite');
    const line = put(box, 'div', 'tp-stops'), stops = [0, 1, 2, 3, 4].map(i => button(line, '', '', () => show(i)));
    const bar = put(box, 'div', 'q-bar'), next = button(bar, 'q-go', '', () => show((at + 1) % 5)), setModel = tabs(bar, t('Model', '模型'), Object.entries(names), k => { model = k; show(at, true); });
    let model = 'glm', at = 2, row, tokens = [], nodes = [];
    function story(key) { row = rows.find(r => r.key === key); ask.textContent = row.prompt; ask.lang = text.lang = row.lang; setStory(key); choose.value = label[key] ? '' : key; say.textContent = ''; show(0, true); }
    function show(i, fresh) {
      const back = !fresh && i < at; at = i;
      const now = split(row.replies[model][i]), same = fresh ? new Map() : align(tokens, now), was = new Map();
      // Note where every kept word is, lay out the new draft, then slide the words from the old place to the new one.
      if (!fresh && !still.matches) nodes.forEach((n, k) => { if (n) was.set(k, n.getBoundingClientRect()); });
      const kept = new Set(same.values()), frame = page.getBoundingClientRect();
      if (!fresh && !still.matches) nodes.forEach((n, k) => {
        if (!n || kept.has(k) || !tokens[k].trim()) return; const r = was.get(k), g = el('span', 'tp-gone', tokens[k]); g.lang = row.lang; g.style.left = r.left - frame.left + 'px'; g.style.top = r.top - frame.top + 'px'; page.append(g); setTimeout(() => g.remove(), 450);
      });
      const fromNodes = nodes; nodes = now.map((w, j) => {
        if (w === '\n') return el('br'); if (/^\s+$/.test(w)) return document.createTextNode(' ');
        if (same.has(j) && fromNodes[same.get(j)]) { const n = fromNodes[same.get(j)]; n.className = ''; return n; }
        return el('span', fresh ? '' : 'tp-new', w);
      });
      text.replaceChildren(...nodes); nodes = nodes.map(n => n.nodeType === 1 && n.tagName === 'SPAN' ? n : null); tokens = now;
      if (was.size) {
        same.forEach((k, j) => { const n = nodes[j], r = was.get(k); if (!n || !r) return; const q = n.getBoundingClientRect(), x = r.left - q.left, y = r.top - q.top; if (Math.abs(x) + Math.abs(y) > .5) n.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.7,.2,1)' }); });
      }
      const steps = data.steps[model]; setModel(model);
      stops.forEach((b, k) => { b.textContent = steps[k]; b.setAttribute('aria-label', t(`Update ${steps[k]}`, `第 ${steps[k]} 次更新`)); b.setAttribute('aria-pressed', k === at); });
      next.textContent = at === 4 ? t('Back to the first', '回到第一稿') : t(`Next: update ${steps[at + 1]}`, `下一稿：第 ${steps[at + 1]} 次更新`);
      const added = nodes.filter(n => n && n.className === 'tp-new' && /[\p{L}\p{N}]/u.test(n.textContent)).length, note = ((remark[row.key] || {})[model] || {})[at];
      say.textContent = note || (fresh ? t('Press Next to see how the draft changed.', '点“下一稿”，看它怎么变。') : !added && !back ? t('The same words as the draft before.', '跟前一稿用词相同。') : t(`${added} ${added === 1 ? 'word is' : 'words are'} new since the draft you just saw.`, `跟刚才那一稿比，有 ${added} 个新词。`));
    }
    const asked = rows[Number(query.get('draft')) - 1]; if (query.get('model') === 'inkling') model = 'inkling';
    story(asked ? asked.key : 'lunch'); if (!asked) show(2, true);
    else { const s = data.steps[model].indexOf(Number((query.get('steps') || '').split('-')[1])); if (s > 0) show(s, true); }
    return { go(d) { if (d.model) model = d.model; if (!row || d.story !== row.key) story(d.story); if (d.at !== undefined) show(d.at); } };
  }

  // ---- 6: 209 requests, ten saves -----------------------------------------
  function mountChecks(fig) {
    const box = body(fig), grid = window.TeoStory.grid, n = grid.glm.slots.length, cols = 19, rows = n / cols; let metric = 'pass', chosen = null;
    const words = {
      pass: [t('Passed my checks', '通过检查'), t('One line, the right number, the exact phrase, and no forbidden word.', '只有一行，数字对，指定短语一字不差，没有禁用词。')],
      same: [t('Never changed', '措辞没变'), t('Word for word the same as that model’s first draft.', '跟这个模型的第一稿一字不差。')],
      close: [t('Copied the notes', '照抄要点'), t('At least 90% of the wording follows the notes.', '至少 90% 的措辞照着要点走。')],
    };
    const set = tabs(box, t('Show', '显示'), Object.entries(words).map(([k, v]) => [k, v[0]]), k => { metric = k; paint(); }), say = put(box, 'p', 'q-say'), views = [];
    for (const m of ['inkling', 'glm']) {
      put(box, 'p', 'q-label tp-run', names[m]); const line = put(box, 'div', 'tp-saves');
      grid[m].steps.forEach((s, j) => { const c = put(line, 'div'), b = put(c, 'b'), canvas = put(c, 'canvas'); canvas.setAttribute('role', 'img'); put(c, 'span', 'q-label', j ? String(s) : t('update ', '第 ') + s + t('', ' 次')); views.push({ m, j, s, b, canvas });
        canvas.onclick = e => { const r = canvas.getBoundingClientRect(), x = clamp(Math.floor((e.clientX - r.left) / r.width * cols), 0, cols - 1), y = clamp(Math.floor((e.clientY - r.top) / r.height * rows), 0, rows - 1); follow(x + y * cols); }; });
    }
    const bar = put(box, 'div', 'q-bar'), back = button(bar, 'q-btn', '←', () => follow(chosen === null ? n - 1 : (chosen + n - 1) % n)), on = button(bar, 'q-btn', '→', () => follow(chosen === null ? 0 : (chosen + 1) % n)), story = put(bar, 'p', 'q-label');
    back.setAttribute('aria-label', t('Previous request', '上一个请求')); on.setAttribute('aria-label', t('Next request', '下一个请求'));
    const genre = { chat: t('chat message', '聊天消息'), request: t('request to an AI', '给 AI 的请求'), essay: t('essay', '随笔'), blog: t('blog paragraph', '博客段落'), email: t('email', '邮件') };
    function draw(v) {
      const w = v.canvas.clientWidth; if (!w) return; const d = w / cols, s = canvasOf(v.canvas, d * rows), g = s.g;
      grid[v.m].slots.forEach((q, i) => { const x = (i % cols + .5) * d, y = (Math.floor(i / cols) + .5) * d; g.beginPath(); g.arc(x, y, d * .36, 0, 7); g.fillStyle = q[metric][v.j] ? tint[v.m] : LINE; g.globalAlpha = chosen === null || chosen === i ? 1 : .35; g.fill(); });
      if (chosen !== null) { g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc((chosen % cols + .5) * d, (Math.floor(chosen / cols) + .5) * d, Math.max(4, d * .7), 0, 7); g.stroke(); }
    }
    function follow(i) {
      chosen = i === chosen ? null : i; views.forEach(draw);
      if (chosen === null) { story.textContent = t('Tap a dot to follow one request through both models.', '点一个点，跟着一个请求看完两个模型。'); return; }
      const q = grid.glm.slots[chosen], hit = m => grid[m].slots[chosen][metric].filter(Boolean).length, lang = q.lang === 'zh' ? t('Chinese', '中文') : t('English', '英文');
      story.textContent = t(`Request ${chosen + 1}, ${lang} ${genre[q.genre] || q.genre}: ${hit('inkling')} of 5 for Inkling, ${hit('glm')} of 5 for GLM.`, `第 ${chosen + 1} 个请求，${lang}${genre[q.genre] || q.genre}：Inkling 5 次里 ${hit('inkling')} 次，GLM 5 次里 ${hit('glm')} 次。`);
    }
    function paint() {
      set(metric); const every = m => grid[m].slots.filter(q => q[metric].every(Boolean)).length, both = grid.glm.slots.filter((q, i) => q[metric].every(Boolean) && grid.inkling.slots[i][metric].every(Boolean)).length;
      say.textContent = words[metric][1] + ' ' + (metric === 'pass' ? t(`${both} of ${n} requests passed all ten times.`, `${n} 个请求里，${both} 个十次全过。`) : t(`All five times: ${every('inkling')} requests for Inkling, ${every('glm')} for GLM.`, `五次都是这样的：Inkling ${every('inkling')} 个，GLM ${every('glm')} 个。`));
      for (const v of views) { const c = grid[v.m].slots.filter(q => q[metric][v.j]).length; v.b.textContent = c; v.canvas.setAttribute('aria-label', `${names[v.m]}, ${v.s}: ${c} / ${n}`); draw(v); }
      const c = chosen; chosen = null; if (c !== null) follow(c); else story.textContent = t('Tap a dot to follow one request through both models.', '点一个点，跟着一个请求看完两个模型。');
    }
    onWidth(box, () => views.forEach(draw)); paint();
    return { go(k) { metric = k; paint(); } };
  }

  // ---- 7: who won, if you choose what counts ------------------------------
  function mountWeights(fig, data) {
    const box = body(fig), keys = data.tasks, equal = Object.fromEntries(keys.map(k => [k, 20])); let weight = { ...equal }, by = 'final', gone = () => {}, seen = null;
    const top = put(box, 'div', 'q-bar'), set = tabs(top, t('Compare', '比什么'), [['final', t('Where they ended', '最后成绩')], ['gain', t('How far they came', '进步幅度')]], k => { by = k; paint(true); });
    const say = put(box, 'p', 'q-say'); say.setAttribute('aria-live', 'polite'); const plot = put(box, 'div', 'tp-plot'), svg = mark(plot, 'svg', { role: 'img', 'aria-label': t('Both models on one line', '两个模型在同一条线上') }), list = put(box, 'div', 'tp-weights'), rows = {};
    for (const k of keys) {
      const r = put(list, 'label', 'q-slide'); put(r, 'span', 'tp-kind', kinds[k]); const input = put(r, 'input'); input.type = 'range'; input.min = 0; input.max = 100; input.value = 20; const share = put(r, 'b'), gap = put(r, 'span', 'tp-gap');
      input.oninput = () => { weight[k] = +input.value; paint(); }; rows[k] = { input, share, gap };
    }
    const bar = put(box, 'div', 'q-bar'), preset = (text, w) => button(bar, 'q-btn', text, () => { weight = { ...w }; for (const k of keys) rows[k].input.value = weight[k]; paint(true); });
    const most = f => { const v = keys.map(k => data.validation[k][f]), m = Math.max(...v); return Object.fromEntries(keys.map((k, i) => [k, Math.max(.3, v[i] / m * 100)])); };
    preset(t('A fifth each', '各占五分之一'), equal); preset(t('By length', '按篇幅'), most('bytes')); preset(t('No email', '去掉邮件'), { ...equal, email: 0 }); preset(t('Only essays', '只看随笔'), { message: 0, request: 0, published: 0, essay: 100, email: 0 });
    const value = (k, m) => { const [a, b] = data.scores[k][m]; return by === 'final' ? b : a - b; };
    let W = 0, now = null;
    function draw() {
      if (!W || !now) return; const h = 84, l = 8, r = W - 8, max = .7, x = v => l + clamp(v / max, 0, 1) * (r - l), y = 40;
      svg.setAttribute('width', W); svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${W} ${h}`); svg.replaceChildren();
      mark(svg, 'path', { d: `M${l} ${y}H${r}`, stroke: LINE }); for (const v of [0, .2, .4, .6]) { mark(svg, 'path', { d: `M${x(v)} ${y - 4}V${y + 4}`, stroke: GREY }); mark(svg, 'text', { x: v === .6 ? r : x(v), y: h - 20, 'text-anchor': v === .6 ? 'end' : v ? 'middle' : 'start' }, v === .6 ? t('0.6 bits per byte', '0.6 比特/字节') : v); }
            mark(svg, 'path', { d: `M${x(now.glm)} ${y}H${x(now.inkling)}`, stroke: INK, 'stroke-width': 2 });
      const left = now.glm < now.inkling ? 'glm' : 'inkling'; for (const m of ['glm', 'inkling']) { mark(svg, 'circle', { cx: x(now[m]), cy: y, r: 7, fill: tint[m] }); const end = m === left ? 'end' : 'start', px = x(now[m]) + (m === left ? -2 : 2); mark(svg, 'text', { x: px, y: y - 16, 'text-anchor': end, style: `fill:${tint[m]};font-weight:500` }, `${short[m]} ${num(now[m], 3)}`); }
    }
    function paint(slow) {
      set(by); const all = keys.reduce((a, k) => a + weight[k], 0), w = k => all ? weight[k] / all : .2, mean = m => keys.reduce((a, k) => a + w(k) * value(k, m), 0), to = { glm: mean('glm'), inkling: mean('inkling') }, gap = to.inkling - to.glm;
      for (const k of keys) { rows[k].share.textContent = Math.round(w(k) * 100) + '%'; const g = value(k, 'inkling') - value(k, 'glm'), win = (by === 'final' ? g < 0 : g > 0) ? 'inkling' : 'glm'; rows[k].gap.textContent = t(`${short[win]} by ${num(Math.abs(g), 3)}`, `${short[win]} 领先 ${num(Math.abs(g), 3)}`); rows[k].gap.style.color = tint[win]; rows[k].input.setAttribute('aria-valuetext', rows[k].share.textContent); }
      say.textContent = by === 'final' ? t(`Lower is better, and Inkling ends ${num(-gap, 3)} ahead. It’s ahead on all five kinds, so no mix can change the winner.`, `越低越好，Inkling 最后领先 ${num(-gap, 3)}。五类里它都领先，所以怎么调都改不了赢家。`)
        : gap > 0 ? t(`Further is better, and now Inkling came ${num(gap, 3)} further. Essays are its only win here.`, `越远越好，现在是 Inkling 多进步了 ${num(gap, 3)}。这里它只在随笔上赢。`) : t(`Further is better, and GLM came ${num(-gap, 3)} further. Can you find the mix where it didn’t?`, `越远越好，GLM 多进步了 ${num(-gap, 3)}。你能调出它输的组合吗？`);
      gone(); if (!slow || !now) { now = to; draw(); return; } const from = now; gone = ease(500, q => { now = { glm: from.glm + (to.glm - from.glm) * q, inkling: from.inkling + (to.inkling - from.inkling) * q }; draw(); });
    }
    onWidth(plot, v => { W = v; draw(); }); paint();
    return { go(k) { by = k; paint(true); } };
  }

  // ---- Start --------------------------------------------------------------
  const ready = (id, made) => { figures[id] = made; $(id).classList.add('ready'); };
  const fail = id => e => { console.error(e); figureFailed($(id)); };
  const play = get('play.json');
  play.then(d => ready('tp-guess', mountGuess(d))).catch(fail('tp-guess'));
  const plan = { 'tp-diet': () => play.then(d => mountDiet($('tp-diet'), d)), 'tp-points': () => examples().then(d => mountPoints($('tp-points'), d)), 'tp-early': () => play.then(d => mountEarly($('tp-early'), d)), 'tp-words': () => examples().then(d => mountWords($('tp-words'), d)), 'tp-checks': async () => mountChecks($('tp-checks')), 'tp-weights': () => play.then(d => mountWeights($('tp-weights'), d)) };
  const begun = {};
  const begin = id => begun[id] || (begun[id] = plan[id]().then(made => ready(id, made)).catch(fail(id)));
  for (const id in plan) whenNear($(id), () => { begin(id); });
  // A link in the text sets its figure up: data-go holds what to show.
  document.addEventListener('click', async e => {
    const a = e.target.closest('a.act[data-go]'); if (!a) return; const id = a.getAttribute('href').slice(1);
    if (plan[id]) await begin(id); if (figures[id] && figures[id].go) figures[id].go(JSON.parse(a.dataset.go));
  });
})();
