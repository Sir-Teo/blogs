/* "How long can you avoid a sunflower?": seven figures in thin lines. The mathematics is in proof-sunflower-core.js,
   the shared look in quiet.css. */
(function () {
  'use strict';
  const M = window.SunflowerMath; if (!M || !document.getElementById('sf-words')) return;
  const zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => zh ? cn : en, still = matchMedia('(prefers-reduced-motion: reduce)');
  const INK = '#282828', FAINT = '#757270', LINE = '#dedcd8', HAIR = '#eeece9', ONE = '#0155bf', TWO = '#c2500a';
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, num = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }), range = n => Array.from({ length: n }, (_, i) => i);
  const signed = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), d), b1 = t => `<b class="sf-one">${t}</b>`, b2 = t => `<b class="sf-two">${t}</b>`;
  const list = a => a.length < 2 ? a[0] : zh ? a.slice(0, -1).join('、') + ' 和 ' + a.at(-1) : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

  // ---- small parts ---------------------------------------------------------
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const button = (text, fn, cls = 'q-btn') => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const bar = (...parts) => { const b = el('div', 'q-bar'); b.append(...parts); return b; };
  const say = () => { const p = el('p', 'q-say'); p.setAttribute('role', 'status'); return p; };
  function tabs(name, items, now, fn) {
    const t = el('div', 'q-tabs'); t.setAttribute('role', 'group'); t.setAttribute('aria-label', name);
    items.forEach(([k, text]) => { const b = button(text, () => { t.set(k); fn(k); }, ''); b.k = k; t.append(b); });
    t.set = k => [...t.children].forEach(b => b.setAttribute('aria-pressed', String(b.k) === String(k))); t.set(now); return t;
  }
  function slider(name, min, max, step, now, show, fn) {
    const l = el('label', 'q-slide', `<span>${name}</span><input type="range" min="${min}" max="${max}" step="${step}"><b></b>`), i = l.children[1], b = l.children[2];
    const text = () => { b.textContent = show(+i.value); i.setAttribute('aria-valuetext', b.textContent); };
    l.set = v => { i.value = v; text(); }; i.addEventListener('input', () => { fn(+i.value); text(); }); l.set(now); return l;
  }
  const more = (title, html) => el('details', 'q-more', `<summary>${title}</summary>${html}`);
  const table = (head, rows) => `<table class="q-table"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const label = t => `<p class="q-label">${t}</p>`;
  const svg = (w, h, inner, name) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${name ? `role="img" aria-label="${name}"` : 'aria-hidden="true"'}>${inner}</svg>`;
  const word = (x, y, t, { at = 'middle', ink = FAINT, size = 12, w = 400, halo = 0, cls = '' } = {}) => `<text x="${x.toFixed(1)}" y="${(y + size * .35).toFixed(1)}" text-anchor="${at}" fill="${ink}" font-size="${size}" font-weight="${w}"${cls ? ` class="${cls}"` : ''}${halo ? ' stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke"' : ''}>${t}</text>`;
  const seg = (a, b, c, d, ink = LINE, w = 1, dash = '') => `<path d="M${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${d.toFixed(1)}" stroke="${ink}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const dot = (x, y, r, fill, line = 'none', w = 1.5) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" stroke="${line}" stroke-width="${w}"/>`;
  // Builds a figure when it comes near. fn(body, fig) returns what a link in the text may ask for.
  const built = {};
  function build(id, fn) {
    const fig = document.getElementById(id); if (!fig) return;
    built[id] = new Promise(done => {
      let begun = false; const run = () => { if (begun) return; begun = true; try { fig.jump = fn(fig.querySelector('.sf-body'), fig); fig.classList.add('ready'); done(fig); } catch (e) { console.error(e); window.figureFailed && window.figureFailed(fig); } };
      fig.begin = run; window.whenNear ? window.whenNear(fig, run) : run();
    });
  }
  // Calls fn with the width of a box, now and whenever it changes.
  function sized(box, fn) { let w = 0; const go = () => { const n = Math.floor(box.clientWidth); if (n && n !== w) { w = n; fn(n); } }; new ResizeObserver(go).observe(box); go(); }
  // Runs draw(seconds) on every frame until it answers false, and only while the box can be seen.
  function motor(box, draw) {
    let id = 0, last = 0, seen = false; const tick = now => { id = 0; const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now; if (draw(dt)) wake(); else last = 0; }, wake = () => { if (!id && seen && !document.hidden) id = requestAnimationFrame(tick); };
    new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; wake(); }).observe(box); document.addEventListener('visibilitychange', wake); return wake;
  }
  function pen(c, w, h) { const r = Math.min(2, devicePixelRatio || 1), W = Math.round(w * r), H = Math.round(h * r); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c.style.height = h + 'px'; } const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.textBaseline = 'middle'; g.lineCap = 'round'; return g; }
  // A round handle laid over a drawing: drag it, or use the arrow keys.
  function grip(name, move, wide) {
    const b = el('button', 'sf-grip'); b.type = 'button'; b.setAttribute('aria-label', name); if (wide) b.classList.add('side'); let at = null;
    b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); at = [e.clientX, e.clientY]; });
    b.addEventListener('pointermove', e => { if (!at) return; const d = [e.clientX - at[0], e.clientY - at[1]]; at = [e.clientX, e.clientY]; move(d[0], d[1]); });
    for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { at = null; move(0, 0, true); });
    b.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); const s = e.shiftKey ? 12 : 3; move(d[0] * s, d[1] * s, true); });
    b.put = (x, y, w = 40, h = 40) => Object.assign(b.style, { left: x - w / 2 + 'px', top: y - h / 2 + 'px', width: w + 'px', height: h + 'px' }); return b;
  }

  // ---- three sets as three circles -------------------------------------------
  // What all three share goes in the middle, what exactly two share goes between those two, the rest stays outside.
  function circles(sets, names, R = 78) {
    const w = Math.round(R * 3.3), h = Math.round(R * 2.92 + 46), cx = w / 2, cy = R * 1.6 + 23, turn = [-90, 30, 150].map(a => a * Math.PI / 180), at = (a, r) => [cx + r * R * Math.cos(a), cy + r * R * Math.sin(a)], full = sets.every(Boolean);
    const all = [...new Set(sets.flatMap(s => s || []))], who = x => [0, 1, 2].filter(i => sets[i] && sets[i].includes(x)), good = full && !all.some(x => who(x).length === 2); let out = '';
    sets.forEach((s, i) => { const [x, y] = at(turn[i], .6); out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${R}" fill="${good ? ONE : 'none'}" fill-opacity=".07" stroke="${s ? good ? ONE : INK : '#c9c6c2'}" stroke-width="1.25"${s ? '' : ' stroke-dasharray="3 4"'}/>`; });
    const spots = { 1: [[0, 0]], 2: [[-.17, 0], [.17, 0]], 3: [[0, -.17], [-.17, .13], [.17, .13]] };
    const group = (letters, x, y, ink, ring) => { if (!letters.length) return; spots[letters.length].forEach(([dx, dy], i) => { const X = x + dx * R * (ring ? 1.25 : 1), Y = y + dy * R * (ring ? 1.25 : 1); if (ring) out += dot(X, Y, 11, '#fff', TWO); out += word(X, Y, letters[i], { ink, size: 17, w: 500 }); }); };
    [0, 1, 2].forEach(i => group(all.filter(x => who(x).length === 1 && who(x)[0] === i), ...at(turn[i], 1.12), INK));
    [[0, 1, -30], [1, 2, 90], [0, 2, 210]].forEach(([i, j, a]) => { const q = all.filter(x => who(x).length === 2 && who(x).includes(i) && who(x).includes(j)); group(q, ...at(a * Math.PI / 180, .76), full ? TWO : INK, full); });
    group(all.filter(x => who(x).length === 3), cx, cy, ONE);
    names.forEach((n, i) => { if (!n) return; const [x, y] = i ? [at(turn[i], .6)[0] + (i === 1 ? 1 : -1) * R * .3, h - 9] : [cx, 9]; out += word(x, y, n, { size: 14, ink: good ? ONE : INK, w: 500 }); });
    return svg(w, h, out, full ? names.join(', ') + L(good ? ': a sunflower' : ': not a sunflower', good ? '：是向日葵' : '：不是向日葵') : L('Three circles, one for each set', '三个圆，每个代表一个集合'));
  }

  // ================================================================ 1. the game
  const NINE = [5, 6, 8, 10, 11, 16, 19, 20, 25], text = i => M.WORDS[i].join(''); let kept = [];
  build('sf-words', body => {
    const cell = [], tried = new Set(); let three = [0, 12, 24], seen = false, best = 0, note = say(), count = el('p', 'sf-count'), grid = el('div', 'sf-grid'), pic = el('div', 'sf-circles');
    grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', L('The 27 words', '27 个单词'));
    for (const e of range(3)) for (const s of range(3)) for (const v of range(3)) { const i = s * 9 + v * 3 + e, b = button(text(i), () => press(i), ''); cell[i] = b; grid.append(b); }
    const again = button(L('Start again', '重新开始'), () => { kept = []; three = [0, 12, 24]; tried.clear(); hello(); }), peek = button(L('Mark blocked', '标出不能选的'), () => { seen = !seen; paint(); }), nine = button(L('Show nine', '看九个'), () => { kept = NINE.slice(); closed(); });
    const left = el('div'); left.append(count, grid, note, bar(again, peek, nine)); const two = el('div', 'sf-two-up'); two.append(left, pic); body.append(two);
    body.append(more(L('Any letters at all: the 20 words nobody can beat', '字母不限：没人能超过的 20 个词'), label(L('With all the letters you like, 20 three-letter sets can avoid a sunflower: ', '字母随便用时，20 个三字母集合可以没有向日葵：') + [...M.TEN, ...M.TEN.map(s => s.map(x => String.fromCharCode(x.charCodeAt(0) + 6)))].map(s => s.join('')).join(' ') + L('. The first ten use the letters a to f, and any two of them meet. The other ten do the same with g to l.', '。前十个用 a 到 f，其中任意两个都有相同的字母。后十个用 g 到 l，道理一样。'))));
    const danger = i => { for (let a = 0; a < kept.length; a++) for (let b = a + 1; b < kept.length; b++) if (M.finisher(kept[a], kept[b]) === i) return [kept[a], kept[b]]; return null; };
    const free = () => range(27).filter(i => !kept.includes(i) && !danger(i));
    function paint() {
      best = Math.max(best, kept.length); const none = kept.length > 1 && !free().length;
      count.innerHTML = `<span class="q-num">${kept.length}</span> <span>${L(kept.length === 1 ? 'word kept' : 'words kept', '个词')}${best > kept.length ? L(`, best ${best}`, `，最好 ${best}`) : ''}</span>`;
      cell.forEach((b, i) => { const k = kept.includes(i), no = !k && (seen || none || tried.has(i)) && !!danger(i); b.setAttribute('aria-pressed', k); b.className = (no ? 'no ' : '') + (three.includes(i) && !k ? 'look' : ''); b.setAttribute('aria-label', text(i) + (no ? L(', would finish a sunflower', '，会凑成向日葵') : '')); });
      peek.setAttribute('aria-pressed', seen); pic.innerHTML = circles([0, 1, 2].map(i => three[i] == null ? null : M.WORDS[three[i]]), three.map(text));
    }
    function hello() { note.innerHTML = L(`<b>bat, hot and cut are a sunflower.</b> They share the ${b1('t')} and nothing else. Keep as many words as you can without ever holding one.`, `<b>bat、hot 和 cut 是一朵向日葵。</b>它们都有 ${b1('t')}，别的字母都不重复。尽量多留单词，手里不能有向日葵。`); paint(); }
    function closed() { three = kept.slice(-3); const f = free().length, n = kept.length; note.innerHTML = f ? n < 2 ? L('Safe. Any second word will do.', '安全。第二个词可以随便选。') : L(`Safe. ${f} more ${f > 1 ? 'words' : 'word'} could join.`, `安全。还有 ${f} 个词可以加入。`) : n > 8 ? L('<b>Nine words, no sunflower.</b> Nobody can keep ten: a search of every possibility found none.', '<b>九个词，没有向日葵。</b>没人能留十个，所有可能都搜过了。') : L(`<b>Stuck at ${n}.</b> Every word left would finish a sunflower. Nine is possible.`, `<b>卡在 ${n} 个。</b>剩下的词都会凑成向日葵。其实可以留到九个。`); if (!n) return hello(); if (n > 2 && f) note.innerHTML += ' ' + why(three); paint(); }
    function why(t) { const bad = M.spoilers(t.map(i => M.WORDS[i])); return L(`${list(t.map(text))} are fine together: ${bad.map(b2).join(L(' and ', ' 和 '))} ${bad.length > 1 ? 'are each' : 'is'} in exactly two of them.`, `${list(t.map(text))} 放在一起没事：${bad.map(b2).join(' 和 ')} 正好在其中两个里。`); }
    function press(i) {
      const at = kept.indexOf(i); if (at >= 0) { kept.splice(at, 1); three = kept.slice(-3); return kept.length ? closed() : hello(); }
      const d = danger(i); if (!d) { kept.push(i); return closed(); }
      tried.add(i); three = [...d, i]; const core = M.WORDS[i].filter(x => d.every(j => M.WORDS[j].includes(x)));
      note.innerHTML = L(`<b>Sunflower.</b> ${list(three.map(text))} share ${core.length ? core.map(b1).join(' and ') + ' and nothing else' : 'nothing at all, and an empty middle counts'}. So ${text(i)} can’t join.`, `<b>向日葵。</b>${list(three.map(text))} ${core.length ? '都有 ' + core.map(b1).join(' 和 ') + '，别的都不重复' : '没有任何相同的字母，中间是空的也算'}。所以 ${text(i)} 不能加入。`); paint();
    }
    hello();
    return o => { tried.clear(); if (o.keep) { kept = o.keep.slice(); return closed(); } kept = []; three = o.look; const s = three.map(i => M.WORDS[i]), core = s[0].filter(x => s.every(q => q.includes(x))); note.innerHTML = M.isSunflower(s) ? core.length ? hello() || note.innerHTML : L('<b>A sunflower too.</b> bat, hog and cup share nothing, so the middle is empty.', '<b>也是向日葵。</b>bat、hog 和 cup 没有相同的字母，中间是空的。') : L('<b>Not a sunflower.</b> ', '<b>不是向日葵。</b>') + why(three); paint(); };
  });

  // ================================================================ 2. the machine of 1960
  build('sf-1960', body => {
    const ABC = [...'abcdefgh'], all = []; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) for (let c = b + 1; c < 8; c++) all.push([ABC[a], ABC[b], ABC[c]]);
    let F, frames, at = 0, seed = 2, N = 49, look = null; const note = say(), grid = el('div', 'sf-sets'), side = el('div', 'sf-side'), bars = el('div', 'sf-letters'), pic = el('div', 'sf-circles'), sum = el('p', 'sf-sum');
    const cells = all.map(s => { const d = el('span', '', s.map(x => `<i>${x}</i>`).join('')); grid.append(d); return d; }), cols = ABC.map(x => { const b = button('', () => { look = look === x ? null : x; show(); }, ''); bars.append(b); return b; });
    const next = button('', () => { at = at === frames.length - 1 ? 0 : at + 1; look = null; show(); }, 'q-go'), fresh = button(L('New sets', '换一批'), () => { seed++; make(); }), many = slider(L('Sets', '集合'), 8, 56, 1, N, v => v, v => { N = v; make(); });
    side.append(bars, pic, sum); const two = el('div', 'sf-two-up'); two.append(grid, side); body.append(note, two, bar(next, fresh, many));
    body.append(more(L('Why more than 48 can never fail', '为什么多于 48 个就不会失手'), label(L('Two sets that don’t touch hold 6 letters, and every set has one of the 6. So more than 48 sets leave more than 8 behind the busiest letter. Each of those has 2 letters to go. If only two of them don’t touch, they hold 4 letters, and more than 2 sets are left behind the busiest. Each of those has 1 letter to go, all different, so any three of them finish a sunflower. For sets of k things the same count gives 2k × (2k − 2) × … × 2.', '两个互不相碰的集合一共 6 个字母，每个集合都含有其中之一。所以多于 48 个集合时，最忙的那个字母后面还剩多于 8 个。它们各剩 2 个字母。如果只有两个互不相碰，就占 4 个字母，最忙的后面还剩多于 2 个。它们各剩 1 个字母，互不相同，随便三个就是一朵向日葵。集合有 k 样东西时，同样的数法给出 2k × (2k − 2) × … × 2。'))));
    function make() {
      const rnd = M.random(seed * 77 + 5); F = all.map(s => [rnd(), s]).sort((a, b) => a[0] - b[0]).slice(0, N).map(x => x[1]); const run = M.peel(F); frames = [{ kind: 'pool', core: [] }]; frames.some = !!M.findSunflower(F);
      for (const q of run.steps) { if (q.over) frames.push({ kind: 'stuck', core: q.core }); else if (q.disjoint.length === 3) frames.push({ kind: 'flower', core: q.core, D: q.disjoint }); else frames.push({ kind: 'side', core: q.core, D: q.disjoint, sets: q.sets.length }, { kind: 'busy', core: q.core, D: q.disjoint, count: q.count, pick: q.pick, sets: q.sets.length }); }
      at = 0; look = null; show();
    }
    function show() {
      const f = frames[at], has = (s, x) => s.includes(x), live = s => F.includes(s) && f.core.every(x => has(s, x)), used = f.D ? new Set(f.D.flat()) : new Set(), D = f.D ? f.D.map(d => [...d, ...f.core].sort().join('')) : [], left = 3 - f.core.length, end = f.kind === 'flower', n = used.size, mid = b1(f.core.at(-1) || '');
      const alive = all.filter(live), count = Object.fromEntries(ABC.map(x => [x, alive.filter(s => has(s, x)).length])), top = Math.max(1, ...ABC.filter(x => !f.core.includes(x)).map(x => count[x]));
      cells.forEach((c, i) => { const s = all[i], on = live(s), d = D.includes(s.join('')), out = on && (look ? !has(s, look) : f.kind === 'busy' && !has(s, f.pick)); c.hidden = !F.includes(s); c.className = !on ? 'gone' : d ? 'pick' : out ? 'out' : ''; [...c.children].forEach((e, j) => { e.className = f.core.includes(s[j]) ? 'core' : look ? (s[j] === look ? 'hit' : '') : f.kind === 'busy' ? (s[j] === f.pick ? 'hit' : '') : used.has(s[j]) && !end ? 'hit' : ''; }); });
      ABC.forEach((x, i) => { const b = cols[i], inCore = f.core.includes(x), hot = used.has(x); b.disabled = inCore; b.className = (hot ? 'hot ' : '') + (f.kind === 'busy' && f.pick === x ? 'top' : '') + (look === x ? ' look' : ''); b.innerHTML = `<span>${inCore ? '' : count[x]}</span><u style="height:${inCore ? 0 : Math.round(70 * count[x] / top)}px"></u><b>${x}</b>`; b.setAttribute('aria-label', L(`Letter ${x}: in ${count[x]} sets`, `字母 ${x}：在 ${count[x]} 个集合里`)); b.setAttribute('aria-pressed', look === x); });
      bars.hidden = end; pic.hidden = !end; if (end) pic.innerHTML = circles(f.D.map(d => [...f.core, ...d]), D);
      const step = f.kind === 'side' || f.kind === 'busy' ? f.core.length : -1; sum.innerHTML = [6, 4, 2].map((v, i) => i === step ? b1(v) : v).join(' × ') + ' = 48' + `<small>${L('the most sets that can hold out', '最多能撑住的集合数')}</small>`;
      let s = '';
      if (f.kind === 'pool') s = L(`${N} sets of three letters, all different. The bars count how many sets hold each letter. Is there a sunflower?`, `${N} 个各不相同的三字母集合。柱子数的是每个字母在几个集合里。这里面有向日葵吗？`);
      if (f.kind === 'side') s = (f.core.length ? L(`${f.sets} sets are left. Forget the ${mid} they share.`, `还剩 ${f.sets} 个集合，先不管它们都有的 ${mid}。`) + ' ' : '') + L(`Pick sets that don’t touch. Only ${f.D.length > 1 ? 'two fit' : 'one fits'}: ${b1(list(D))}. So every other set holds one of their ${b1(n + ' letters')}.`, `挑互不相碰的集合，只放得下${f.D.length > 1 ? '两个' : '一个'}：${b1(list(D))}。所以其余每个集合都含有这 ${b1(n + ' 个字母')}之一。`);
      if (f.kind === 'busy') s = L(`${f.sets} sets and ${n} letters, so some letter is in at least ${Math.ceil(f.sets / n)}. The busiest is ${b1(f.pick)}, in ${f.count.get(f.pick)}. Keep those and put ${b1(f.pick)} in the middle.`, `${f.sets} 个集合，${n} 个字母，所以总有一个字母至少在 ${Math.ceil(f.sets / n)} 个里。最忙的是 ${b1(f.pick)}，在 ${f.count.get(f.pick)} 个里。留下它们，把 ${b1(f.pick)} 放到中间。`);
      if (end) s = L(`<b>Sunflower.</b> ${list(D)} ${f.core.length ? `share ${b1(f.core.join(' and '))} and nothing else` : 'don’t touch, and an empty middle counts'}.`, `<b>向日葵。</b>${list(D)} ${f.core.length ? `都有 ${b1(f.core.join(' 和 '))}，别的都不重复` : '互不相碰，中间是空的也算'}。`);
      if (f.kind === 'stuck') s = L('<b>Too few sets left, so the machine gives up.</b> ', '<b>剩下的集合太少，机器放弃了。</b>') + (frames.some ? L('There is a sunflower in there, but this way of looking missed it.', '里面其实有向日葵，只是这种找法漏掉了。') : L('And there really is no sunflower in there.', '里面也确实没有向日葵。'));
      if (look) s = L(`${b1(look)} is in ${count[look]} of the ${alive.length} sets.`, `${alive.length} 个集合里，有 ${count[look]} 个含有 ${b1(look)}。`);
      note.innerHTML = s; next.textContent = at === frames.length - 1 ? L('Start over', '从头再来') : at ? L('Next step', '下一步') : L('Run the proof', '开动证明');
    }
    make(); return o => { N = o.sets; seed = o.seed; many.set(N); make(); at = o.end ? frames.length - 1 : 1; show(); };
  });

  // ================================================================ 3. colouring at random
  build('sf-net', body => {
    const KS = [1, 2, 4, 8, 16, 32, 64], WHO = [L('blue', '蓝色'), L('orange', '橙色'), L('black', '黑色')], INKS = [ONE, TWO, INK]; let k = 16, m = 8, col = [], plain = false, rnd = M.random(9), W = 0, H = 0, G, wave = 9, hover = -1;
    const note = say(), odds = el('p', 'sf-count'), c = el('canvas'), box = el('div', 'sf-dots'); box.append(c); c.setAttribute('role', 'img');
    const go = button(L('Colour at random', '随机上色'), () => { plain = false; toss(); wave = still.matches ? 9 : 0; }, 'q-go'), look = button(L('Just look', '直接看'), () => { plain = !plain; wave = still.matches ? 9 : 0; tell(); });
    const ks = slider(L('Columns', '列数'), 0, 6, 1, 4, v => KS[v], v => { k = KS[v]; lay(); toss(); }), ms = slider(L('Dots in each', '每列点数'), 3, 16, 1, m, v => v, v => { m = v; lay(); toss(); });
    const many = button(L('Try it 1,000 times', '试 1,000 次'), () => { let ok = 0; for (let q = 0; q < 1000; q++) { let good = true; for (let a = 0; a < k && good; a++) { let s = 0; for (let b = 0; b < m; b++) s |= 1 << Math.floor(rnd() * 3); good = s === 7; } ok += good; } res.textContent = L(`${num(ok)} of 1,000 tries worked. The exact chance is ${chance()}.`, `1,000 次里成功了 ${num(ok)} 次。精确的概率是 ${chance()}。`); }), res = el('p', 'q-label'); res.setAttribute('role', 'status');
    const deep = more(L('Test the number, and how tall the columns must be', '检验这个数，以及每列需要多少点'), ''); deep.append(bar(many, res), el('div', 'sf-gap', table([L('Columns', '列数'), L('Dots in each for an even chance', '一半机会需要的每列点数')], [1, 4, 16, 64, 1024].map(q => [num(q), M.dotsNeeded(q)]))));
    body.append(odds, box, note, bar(go, look, ks, ms), deep);
    const chance = () => { const p = M.netChance(k, m); return p >= .995 ? L('over 99%', '超过 99%') : p >= .01 ? Math.round(p * 100) + '%' : p >= 1e-6 ? L('1 in ', '1 / ') + (+(1 / p).toPrecision(2)).toLocaleString('en-US') : L('under 1 in a million', '不到百万分之一'); };
    const shade = (a, b) => plain ? b < 3 ? b : -1 : col[a * m + b], missing = a => { const s = new Set(range(m).map(b => shade(a, b))); return [0, 1, 2].filter(q => !s.has(q)); };
    function toss() { col = range(k * m).map(() => Math.floor(rnd() * 3)); hover = -1; tell(); }
    function tell() {
      const fail = [0, 0, 0]; range(k).forEach(a => missing(a).forEach(q => fail[q]++)); const worst = fail.indexOf(Math.max(...fail)); look.setAttribute('aria-pressed', plain); res.textContent = '';
      odds.innerHTML = `<span class="q-num">${chance()}</span> <span>${L('chance that all three colours reach every column', '三种颜色都到达每一列的机会')}</span>`;
      note.innerHTML = hover >= 0 ? missing(hover).length ? L(`Column ${hover + 1} has no ${list(missing(hover).map(q => WHO[q]))}.`, `第 ${hover + 1} 列没有${list(missing(hover).map(q => WHO[q]))}。`) : L(`Column ${hover + 1} has all three colours.`, `第 ${hover + 1} 列三种颜色都有。`)
        : plain ? L('The top row is one set, the second row another, the third row a third. They don’t touch: a sunflower, however many columns there are.', '第一行是一个集合，第二行是一个，第三行又是一个。它们互不相碰，就是向日葵，有多少列都行。')
        : !fail[worst] ? L('<b>It worked.</b> Every colour reaches every column, so each colour holds a whole set.', '<b>成功。</b>每种颜色都到了每一列，所以每种颜色里都有一整个集合。') : L(`<b>It failed.</b> ${WHO[worst][0].toUpperCase() + WHO[worst].slice(1)} is missing from ${fail[worst]} of the ${k} ${k > 1 ? 'columns' : 'column'}, so it holds no whole set.`, `<b>失败。</b>${k} 列里有 ${fail[worst]} 列没有${WHO[worst]}，${WHO[worst]}里就凑不出一整个集合。`);
      c.setAttribute('aria-label', L(`${k} columns of ${m} dots in three colours`, `${k} 列，每列 ${m} 个点，三种颜色`)); wake();
    }
    function lay() { if (!W) return; H = W < 600 ? 240 : 280; let top = null; for (let rows = 1; rows <= 4; rows++) { const per = Math.ceil(k / rows), s = Math.min(34, W / per, (H - 16 * rows) / rows / m); if (!top || s > top.s + .5) top = { rows, per, s }; } G = top; G.x = (W - G.per * G.s) / 2; G.high = m * G.s + 16; G.y = (H - G.rows * G.high) / 2; }
    const place = a => { const r = Math.floor(a / G.per); return [G.x + (a % G.per + .5) * G.s, G.y + r * G.high]; };
    const wake = motor(box, dt => {
      if (!G) return false; wave += dt * 2.6; const g = pen(c, W, H), r = G.s * .32;
      for (let a = 0; a < k; a++) {
        if (a / k > wave) break; const [x, y] = place(a), miss = missing(a); if (a === hover) { g.fillStyle = '#f7f6f4'; g.fillRect(x - G.s / 2, y - 2, G.s, m * G.s + 4); }
        for (let b = 0; b < m; b++) { const q = shade(a, b), Y = y + (b + .5) * G.s; mark(g, q, x, Y, r, miss.length && !plain); }
        // under a column that fails: the colour it lacks
        if (miss.length && !plain) { g.fillStyle = INK; g.fillRect(x - G.s * .3, y + m * G.s + 5, G.s * .6, 1.5); }
      } return wave < 1;
    });
    // disc, ring and square, so that the three colours differ in shape as well
    function mark(g, q, x, y, r) { g.fillStyle = g.strokeStyle = q < 0 ? LINE : INKS[q]; g.beginPath(); if (q === 1) { g.lineWidth = Math.max(1, r * .42); g.arc(x, y, r - g.lineWidth / 2, 0, 7); g.stroke(); } else if (q === 2) g.fillRect(x - r * .8, y - r * .8, r * 1.6, r * 1.6); else { g.arc(x, y, q < 0 ? r * .6 : r, 0, 7); g.fill(); } }
    const point = e => { const b = c.getBoundingClientRect(), x = e.clientX - b.left - G.x, r = Math.floor((e.clientY - b.top - G.y) / G.high), a = r * G.per + Math.floor(x / G.s), n = x >= 0 && x < G.per * G.s && r >= 0 && r < G.rows && a < k ? a : -1; if (n !== hover) { hover = n; tell(); } };
    c.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') point(e); }); c.addEventListener('click', point); c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && hover >= 0) { hover = -1; tell(); } });
    sized(box, w => { W = w; lay(); wake(); }); toss();
    return o => { k = o.k; m = o.m; ks.set(KS.indexOf(k)); ms.set(m); lay(); toss(); plain = !!o.look; wave = still.matches ? 9 : 0; tell(); };
  });

  // ================================================================ 4. sixty-six years of bounds
  build('sf-race', body => {
    const LO = 3, HI = 1e5, TOP = 1e5, spot = q => Math.log(q / LO) / Math.log(HI / LO), size = u => Math.round(LO * Math.pow(HI / LO, u)); let year = 1960, k = 1000, W = 0, H = 0, level = .34;
    const note = say(), box = el('div', 'sf-plot'), pic = el('div'), years = tabs(L('Year of the proof', '证明的年份'), [[1960, '1960'], [2020, '2020'], [2026, '2026']], year, y => { year = y; tell(); }), cut = slider(L('Size of the sets', '集合的大小'), 0, 1, .002, spot(k), () => num(k), v => { k = size(v); tell(); });
    const flat = grip(L('The line of 2026: up and down arrows move it', '2026 年的线：上下方向键移动'), (dx, dy) => { level = clamp(level - dy / (yOf(Math.sqrt(10)) - 14), .04, .97); tell(); }, true); flat.classList.add('tall'); box.append(pic, flat); body.append(years, note, box, bar(cut));
    body.append(more(L('The numbers', '具体数字'), table([L('Size of the sets', '集合的大小'), L('1960 proof', '1960 年的证明'), L('2020 proof', '2020 年的证明')], [100, 1000, 3011, 1e4, 1e5].map(q => [num(q), '×' + num(M.rate1960(q)), '×' + num(M.rate2020(q))])) + label(L('How much one more thing in the sets lets the limit grow. The 1960 column is 2(k!)^(1/k). The 2020 column is 64 × 3 × log₂ k. For 2026 there is no number to put here.', '集合里多一样东西，上限能涨多少倍。1960 年一列是 2(k!)^(1/k)，2020 年一列是 64 × 3 × log₂ k。2026 年没有数字可填。'))));
    const pad = { l: 74, r: 8, t: 14, b: 40 }, xOf = q => pad.l + spot(q) * (W - pad.l - pad.r), yOf = v => H - pad.b - Math.log10(v) / Math.log10(TOP) * (H - pad.t - pad.b);
    function tell() {
      const a = num(M.rate1960(k), k < 60 ? 1 : 0), b = num(M.rate2020(k)), n = num(k), small = W < 600; if (!W) return;
      note.innerHTML = year === 1960 ? L(`For sets of ${n}, the 1960 proof lets the limit grow by a factor of ${b1(a)} for each thing in the set. Bigger sets, bigger factor.`, `集合大小是 ${n} 时，按 1960 年的证明，每样东西让上限乘以 ${b1(a)}。集合越大，倍数越大。`)
        : year === 2020 ? L(`For sets of ${n}: ${b1(b)} with the 2020 proof, ${a} with the 1960 one. ${k < 3011 ? 'The new line wins from 3,011 on.' : 'It climbs slowly, but it never stops.'}`, `集合大小是 ${n} 时，2020 年的证明给出 ${b1(b)}，1960 年的给出 ${a}。${k < 3011 ? '新的线从 3,011 开始占优。' : '它爬得慢，但从不停下。'}`)
        : L(`For sets of ${n}, or of any size: ${b1('the same number')}. Nobody knows which. Drag the line: every height in the blue band fits what is proved.`, `集合大小是 ${n}，或者任何大小，都是${b1('同一个数')}。没人知道是多少。拖动这条线：蓝色区域里的任何高度都符合已经证明的结果。`);
      let s = ''; const right = W - pad.r, floor = yOf(Math.sqrt(10));
      if (year === 2026) s += `<rect x="${pad.l}" y="${pad.t}" width="${right - pad.l}" height="${floor - pad.t}" fill="${ONE}" fill-opacity=".06"/>`;
      for (const v of [1, 10, 100, 1e3, 1e4, 1e5]) s += seg(pad.l, yOf(v), right, yOf(v), v > 1 ? HAIR : LINE) + word(pad.l - 8, yOf(v), '×' + num(v), { at: 'end' });
      for (const v of small ? [10, 100, 1e3, 1e4] : [3, 10, 100, 1e3, 1e4, 1e5]) s += word(Math.min(xOf(v), right - (v === 1e5 ? 18 : 0)), H - pad.b + 14, num(v));
      s += word((pad.l + right) / 2, H - 8, L('things in each set', '每个集合里有几样东西'));
      if (year === 2026) s += seg(pad.l, floor, right, floor, ONE, 1, '3 4') + word(right, floor + 12, L('at least √10, about 3.16', '至少 √10，约 3.16'), { at: 'end', ink: ONE, halo: 1 });
      const cx = xOf(k); s += seg(cx, pad.t, cx, H - pad.b, '#a5a29e');
      const line = (f, on, name, below) => { const c = on ? ONE : '#a5a29e', flip = cx > W * .62, y = yOf(f(k)); s += `<path d="M${range(81).map(i => { const q = LO * Math.pow(HI / LO, i / 80); return xOf(q).toFixed(1) + ' ' + yOf(f(q)).toFixed(1); }).join('L')}" fill="none" stroke="${c}" stroke-width="${on ? 2 : 1.5}"/>` + dot(cx, y, 4.5, c, '#fff', 2) + word(cx + (flip ? -10 : 10), y + (below ? 15 : -15), `${name}  ×${num(f(k), f(k) < 100 ? 1 : 0)}`, { at: flip ? 'end' : 'start', ink: on ? ONE : FAINT, w: on ? 500 : 400, halo: 1, size: 13 }); };
      const over = M.rate2020(k) > M.rate1960(k); line(M.rate1960, year === 1960, '1960', over); line(M.rate2020, year === 2020, '2020', !over);
      const y = floor - level * (floor - pad.t); flat.hidden = year !== 2026; if (year === 2026) { s += seg(pad.l, y, right, y, ONE, 2) + word(pad.l + 10, y - 13, L('2026, height unknown', '2026，高度未知'), { at: 'start', ink: ONE, w: 500, size: 13, halo: 1 }) + dot(pad.l + 8, y, 5, '#fff', ONE, 2); flat.put(pad.l + 8, y); }
      pic.innerHTML = svg(W, H, s, L(`Chart of the growth allowed for each thing, for sets of 3 to 100,000 things. At ${n}: 1960 gives ${a}, 2020 gives ${b}.`, `图：集合大小从 3 到 100,000 时每样东西允许的倍数。大小为 ${n} 时，1960 年给出 ${a}，2020 年给出 ${b}。`));
    }
    let down = false; const drag = e => { const r = pic.getBoundingClientRect(), u = clamp((e.clientX - r.left - pad.l) / (W - pad.l - pad.r)); k = size(u); cut.set(u); tell(); };
    pic.addEventListener('pointerdown', e => { down = true; if (e.pointerType === 'mouse') { pic.setPointerCapture(e.pointerId); drag(e); } }); pic.addEventListener('pointermove', e => { if (down) drag(e); }); pic.addEventListener('click', drag); for (const n of ['pointerup', 'pointercancel']) pic.addEventListener(n, () => { down = false; });
    sized(box, w => { W = w; H = w < 600 ? 320 : 400; tell(); });
    return o => { year = o.year; years.set(year); k = o.k; cut.set(spot(k)); tell(); };
  });

  // ================================================================ 5. every way to pick three
  build('sf-cube', body => {
    const EIGHT = [0, 1, 3, 4, 9, 10, 12, 13], places = [M.START, M.VOWEL, M.END].map(s => [...s]); let family = 'ten', F, tests, cube, at = 0, step = 0, cell = null, yaw = .62, pitch = .42, W = 0, H = 0, order = [], playing = 0;
    const note = say(), box = el('div', 'sf-cube-box'), c = el('canvas'), side = el('div', 'sf-side'), pic = el('div', 'sf-circles'), why = el('p', 'q-say'), steps = el('div', 'q-tabs sf-steps'); c.tabIndex = 0; c.setAttribute('role', 'img'); why.setAttribute('role', 'status');
    const fams = tabs(L('Which sets', '哪些集合'), [['ten', L('Ten sets', '十个集合')], ['mine', L('Your words', '你的单词')], ['bad', L('One word too many', '多了一个词')]], family, f => { stop(); family = f; load(); cell = first(); tell(); }), next = button('', () => { stop(); go(at === tests.length ? 0 : at + 1); }, 'q-go'), all = button('', () => { if (playing) stop(); else { if (at === tests.length) { at = 0; step = 0; } play(); } tell(); });
    box.append(c); side.append(pic, why); const two = el('div', 'sf-two-up wide'); const left = el('div'); left.append(box, steps, bar(next, all)); two.append(left, side); steps.setAttribute('role', 'group'); steps.setAttribute('aria-label', L('Cells left after each check', '每项检查后剩下的格子')); body.append(fams, note, two);
    body.append(more(L('Where √10 comes from', '√10 是怎么来的'), label(L('Take the ten sets and replace each letter by a fresh copy of all ten. That gives 10 × 10³ = 10,000 sets of 9 things, still without a sunflower. Do it again for 10¹³ sets of 27.', '取这十个集合，把每个字母换成一份全新的十个集合，就得到 10 × 10³ = 10,000 个含 9 样东西的集合，仍然没有向日葵。再做一次，得到 10¹³ 个含 27 样东西的集合。')) + table([L('Things in each set', '每个集合几样东西'), L('Sets', '集合数'), L('Factor for each thing', '每样东西的倍数')], [[3, '10', '×' + Math.pow(10, 1 / 3).toFixed(3)], [9, '10⁴', '×' + Math.pow(10, 4 / 9).toFixed(3)], [27, '10¹³', '×' + Math.pow(10, 13 / 27).toFixed(3)], [L('ever more', '越来越多'), '', L('approaches √10 = ', '趋近 √10 = ') + Math.sqrt(10).toFixed(3)]])));
    const parts = i => [Math.floor(i / cube.n / cube.n), Math.floor(i / cube.n) % cube.n, i % cube.n], kind = i => cube.death[i] >= 0 ? 0 : i % (cube.n * cube.n + cube.n + 1) ? 2 : 1, first = () => cube.n * cube.n + 2 * cube.n + (cube.n > 3 ? 4 : 0);
    function load() {
      if (family === 'ten') { F = M.TEN; tests = [...'abcdef'].map(x => [x]); } else { F = (family === 'bad' ? [...EIGHT, 26] : kept.length > 2 ? kept : NINE).map(i => M.WORDS[i]); tests = places; }
      cube = M.cube(F, tests); at = 0; step = 0; order = range(cube.death.length); steps.replaceChildren(...cube.left.map((v, i) => button(`${num(v)}<small>${i ? tests[i - 1].join(' ') : L('all', '全部')}</small>`, () => { stop(); go(i); }, '')));
    }
    const go = v => { at = v; tell(); }, stop = () => { clearInterval(playing); playing = 0; }, play = () => { stop(); playing = setInterval(() => { if (document.hidden) return; if (at < tests.length) go(at + 1); if (at === tests.length) { stop(); tell(); } }, 900); };
    function tell() {
      const n = cube.n, left = cube.left[at], end = at === tests.length, off = (left - n) / 6, t = at ? list(tests[at - 1].map(b1)) : '';
      note.innerHTML = !at ? L(`Teams A, B and C each pick one of the same ${n} sets. That can go ${n} × ${n} × ${n} = <b>${num(cube.left[0])}</b> ways, one dot each.`, `A、B、C 三队从同样的 ${n} 个集合里各挑一个，一共 ${n} × ${n} × ${n} = <b>${num(cube.left[0])}</b> 种方式，一种一个点。`)
        : !end ? L(`Check ${t}: throw out every dot where exactly two teams hold ${tests[0].length > 1 ? 'the same one' : 'it'}. <b>${num(left)}</b> left.`, `检查 ${t}：恰好两个队拿着${tests[0].length > 1 ? '同一个' : '它'}的点，全部扔掉。还剩 <b>${num(left)}</b> 个。`)
        : !off ? L(`${b1(n + ' left')}, the ones where all three teams picked the same set. So there is no sunflower here, and nobody had to look for one.`, `${b1(`剩 ${n} 个`)}，都是三个队挑了同一个集合。所以这里没有向日葵，而且谁也不用去找。`)
        : L(`${left} left. ${b1(n)} have all teams on the same set. The other ${b2(left - n)} are sunflowers: ${off} of them, each in 6 orders.`, `剩 ${left} 个。${b1(n)} 个是三队挑了同一个，另外 ${b2(left - n)} 个是向日葵：${off} 朵，每朵有 6 种排法。`);
      [...steps.children].forEach((b, i) => b.setAttribute('aria-pressed', i === at)); next.textContent = end ? L('Start over', '从头再来') : at ? L('Next check', '下一项检查') : L('First check', '第一项检查'); all.textContent = playing ? L('Pause', '暂停') : L('Run them all', '全部跑一遍');
      const sets = parts(cell).map(i => F[i]), d = cube.death[cell]; pic.innerHTML = circles(sets, sets.map((s, i) => `${'ABC'[i]}: ${s.join('')}`));
      if (d >= 0) { const x = tests[d].find(q => sets.filter(s => s.includes(q)).length === 2), who = [...'ABC'].filter((_, i) => sets[i].includes(x)); why.innerHTML = L(`The circled dot. Only ${who.join(' and ')} hold ${b2(x)}, so check ${d + 1} throws it out.`, `圈出的点：只有 ${who.join(' 和 ')} 拿着 ${b2(x)}，所以第 ${d + 1} 项检查把它扔掉。`); }
      else why.innerHTML = kind(cell) === 1 ? L('The circled dot. All three picked the same set, so no check can object.', '圈出的点：三个队挑了同一个集合，哪项检查都没话说。') : L('The circled dot is a sunflower: no letter is held by exactly two teams.', '圈出的点是一朵向日葵：没有哪个字母恰好被两个队拿着。');
      c.setAttribute('aria-label', L(`A cube of ${num(cube.left[0])} dots, ${num(left)} of them left. Arrow keys turn it.`, `${num(cube.left[0])} 个点组成的立方体，还剩 ${num(left)} 个。方向键转动。`)); wake();
    }
    let see; const aim = () => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), u = Math.min(W, H) * .58; see = p => { const x = p[0] * cy - p[2] * sy, z = p[0] * sy + p[2] * cy, y = p[1] * cp - z * sp, d = p[1] * sp + z * cp, q = 4.6 / (4.6 - d); return [W / 2 + x * u * q, H / 2 - 8 - y * u * q, d, q]; }; };
    const where = i => parts(i).map(v => (v + .5) / cube.n - .5), gone = i => cube.death[i] < 0 ? 0 : clamp(step - cube.death[i]);
    const wake = motor(box, dt => {
      if (!W) return false; step = still.matches ? at : step < at ? Math.min(at, step + dt * Math.max(2.2, (at - step) * 3)) : Math.max(at, step - dt * 8); aim(); const g = pen(c, W, H), n = cube.n, e = .5, r0 = Math.min(W, H) * .58 / n * .14, last = step > tests.length - .5;
      // the box: far edges pale, the three edges the teams pick along in ink
      const corner = range(8).map(i => [i & 1 ? e : -e, i & 2 ? e : -e, i & 4 ? e : -e]), far = corner.reduce((a, b) => see(b)[2] < see(a)[2] ? b : a); g.lineWidth = 1;
      const line = (a, b, ink, dash) => { const p = see(a), q = see(b); g.strokeStyle = ink; g.setLineDash(dash || []); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.setLineDash([]); };
      corner.forEach(a => [0, 1, 2].forEach(d => { if (a[d] < 0) { const b = a.slice(); b[d] = e; line(a, b, a === far || b.every((v, i) => v === far[i]) ? HAIR : LINE); } }));
      const spots = order.filter(i => gone(i) < 1).map(i => [i, see(where(i))]).sort((a, b) => a[1][2] - b[1][2]);
      for (const [i, p] of spots) { const q = gone(i), kd = kind(i), z = clamp((p[2] + .8) / 1.6), v = Math.round(214 - 92 * z); g.fillStyle = kd === 1 && last ? ONE : kd === 2 && last ? TWO : `rgb(${v},${v - 3},${v - 6})`; g.beginPath(); g.arc(p[0], p[1], Math.max(0, r0 * p[3] * (1 - q) * (kd && last ? 1.5 : 1)), 0, 7); g.fill(); }
      // three edges carry the teams' picks: the two near floor edges and the upright one on the left
      const zs = Math.cos(yaw) >= 0 ? e : -e, xs = Math.sin(yaw) >= 0 ? e : -e, up = [[e, e], [e, -e], [-e, e], [-e, -e]].map(q => [see([q[0], 0, q[1]])[0], q]).sort((a, b) => a[0] - b[0])[0][1], me = where(cell), ends = [[me[0], -e, zs], [up[0], me[1], up[1]], [xs, -e, me[2]]], p = see(me), mid = see([0, 0, 0]);
      g.font = '500 13px Inter, system-ui, sans-serif';
      ends.forEach((a, i) => { line(me, a, '#a5a29e', [2, 3]); const q = see(a), m = see([[0, -e, zs], [up[0], 0, up[1]], [xs, -e, 0]][i]), dx = m[0] - mid[0], dy = m[1] - mid[1], l = Math.hypot(dx, dy) || 1, t = `${'ABC'[i]}: ${F[parts(cell)[i]].join('')}`; g.fillStyle = INK; g.beginPath(); g.arc(q[0], q[1], 2.5, 0, 7); g.fill(); const w = g.measureText(t).width, x = q[0] + dx / l * 10; g.textAlign = dx > 0 ? 'left' : 'right'; g.fillText(t, dx > 0 ? Math.min(x, W - w - 2) : Math.max(x, w + 2), Math.min(H - 8, q[1] + (i === 1 ? 0 : 14))); });
      g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], Math.max(6, r0 * 2.1), 0, 7); g.stroke();
      return step !== at;
    });
    let hold = null; const lift = e => { if (!hold) return; const h = hold; hold = null; if (e.type === 'pointerup' && !h.moved) pick(e); };
    c.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') c.setPointerCapture(e.pointerId); hold = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; }); c.addEventListener('pointerup', lift); c.addEventListener('pointercancel', lift);
    c.addEventListener('pointermove', e => { if (!hold) return; if (Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0) > 6) hold.moved = true; if (!hold.moved) return; yaw -= (e.clientX - hold.x) * .008; if (e.pointerType !== 'touch') pitch = clamp(pitch + (e.clientY - hold.y) * .006, .05, 1.3); hold.x = e.clientX; hold.y = e.clientY; wake(); });
    c.addEventListener('keydown', e => { const d = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!d) return; e.preventDefault(); yaw += d[0]; pitch = clamp(pitch + d[1], .05, 1.3); wake(); });
    function pick(e) { const b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let top = null; for (const i of order) { if (gone(i) > .5) continue; const q = see(where(i)), d = Math.hypot(q[0] - x, q[1] - y); if (d < (e.pointerType === 'touch' ? 16 : 9) && (!top || d - q[2] * 4 < top[1])) top = [i, d - q[2] * 4]; } if (top) { cell = top[0]; tell(); } }
    load(); cell = first(); sized(box, w => { W = w; H = w < 420 ? Math.min(320, w * .9) : 420; wake(); }); tell();
    return o => { stop(); family = o.family; fams.set(family); load(); cell = o.cell == null ? first() : o.cell; if (o.play) play(); else { at = o.at; if (at === tests.length && o.cell == null) cell = 4 * (cube.n * cube.n + cube.n + 1); } tell(); };
  });

  // ================================================================ 6. the price of a shared secret
  build('sf-price', body => {
    const ETA = { 3: .4, 4: .14, 5: .075, 6: .05 }, GOOD = { 3: [.55, .12], 4: [.31, .05], 5: [.24, .035], 6: [.195, .022] }; let mode = 'free', P = [[.2, 0], [1.4, 0], [.8, 1.05], [.8, .4]], r = 3, t = .55, eta = .12, W = 0, H = 0, u = 1, ox = 0, oy = 0, shown = 0, edges = {};
    const note = say(), nums = el('div', 'sf-nums'), box = el('div', 'sf-plot'), pic = el('div'), map = el('div', 'sf-plot'), mapPic = el('div'), checks = el('div', 'sf-checks'), two = el('div', 'sf-two-up wide'), side = el('div', 'sf-side'); let grips = [];
    const modes = tabs(L('What is shown', '看什么'), [['free', L('One secret', '一个秘密')], ['plan', L('Three teams', '三个队')]], mode, m => { mode = m; setup(); }), add = button(L('Add a person', '加一个人'), () => { const f = P.length * 2.4; P.push([.8 + .5 * Math.cos(f), .5 + .4 * Math.sin(f)]); setup(); }), less = button(L('Remove one', '减一个人'), () => { P.pop(); setup(); });
    const petals = tabs(L('Petals', '花瓣数'), [3, 4, 5, 6].map(x => [x, x === 3 ? L('3 petals', '3 瓣') : x]), r, x => { r = x; [t, eta] = GOOD[r]; setup(); }), paper = button(L('The paper’s layout', '论文里的布局'), () => { t = 1 / (2 * (r - 1)); eta = t * t / 4; tell(); });
    box.append(pic); map.append(mapPic); side.append(checks, map); two.append(box, side); const controls = bar(add, less, petals, paper), deep = more(L('What slack means', '什么是余量'), label(L('A check compares what two groups know. Its slack is the price of a secret inside the first group, plus the price inside the second, minus the price of one secret shared by both. In “Three teams”, tap a check to see its two groups and the sum. Positive slack means the check has a fixed price however long the names are. The next figure shows why.', '一项检查比较两组人知道的东西。余量等于第一组内部一个秘密的价格，加上第二组内部的价格，减去两组共享一个秘密的价格。在“三个队”里点一项检查，就能看到这两组人和这笔账。余量为正，检查的价格就是固定的，不管名字有多长。下一张图讲为什么。')));
    body.append(modes, note, nums, two, controls, deep);
    const px = p => [ox + p[0] * u, oy + p[1] * u], keep = p => { p[0] = clamp(p[0], (14 - ox) / u, (W - 14 - ox) / u); p[1] = clamp(p[1], (14 - oy) / u, (H - 14 - oy) / u); };
    const loop = (pts, ink, w, dash, fill) => { const h = M.hull(pts).map(px); return `<path d="M${h.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}Z" fill="${fill || 'none'}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`; };
    const bEta = grip(L('Wall B: left and right arrows move it', '墙 B：左右方向键移动'), dx => { eta = clamp(eta + dx / u, 0, ETA[r]); tell(); }, true), bT = grip(L('Team C: left and right arrows move it', 'C 队：左右方向键移动'), dx => { t = clamp(t + dx / u, .02, 1); tell(); }, true), bMap = grip(L('The layout: arrow keys change it', '布局：方向键改变'), (dx, dy) => { t = clamp(t + dx / mw(), .02, 1); eta = clamp(eta - dy / mh * ETA[r], 0, ETA[r]); tell(); });
    box.append(bEta, bT); map.append(bMap); const mh = 130, mw = () => map.clientWidth - 34;
    function setup() {
      const free = mode === 'free'; two.classList.toggle('solo', free); side.hidden = free; add.hidden = less.hidden = !free; petals.hidden = paper.hidden = free; bEta.hidden = bT.hidden = free; add.disabled = P.length > 6; less.disabled = P.length < 3; petals.set(r); modes.set(mode); W = Math.floor(box.clientWidth);
      if (!W) return; H = free ? W < 600 ? 270 : 330 : Math.min(320, W * .84); u = free ? Math.min((H - 40) / 1.15, (W - 40) / 1.5) : Math.min((H - 40) / 1, (W - 56) / 1.44); ox = free ? W / 2 - .8 * u : Math.max(28, (W - 1.2 * u) / 2); oy = free ? (H - 1.05 * u) / 2 : (H - u) / 2;
      grips.forEach(g => g.remove()); grips = free ? P.map((_, i) => { const g = grip(L(`Person ${i + 1}: arrow keys move them`, `第 ${i + 1} 个人：方向键移动`), (dx, dy) => { P[i][0] += dx / u; P[i][1] += dy / u; keep(P[i]); tell(); }); box.append(g); return g; }) : []; if (free) P.forEach(keep); tell();
    }
    function tell() {
      if (!W) return; let s = '';
      if (mode === 'free') {
        const h = M.hull(P), c = M.price(P), w = M.wires(P), inside = P.length - h.length, half = P.length === 3 && Math.abs(w / c - 2) < .004;
        for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) s += seg(...px(P[i]), ...px(P[j]), '#c9c6c2'); s += loop(P, ONE, 2); P.forEach((p, i) => { s += h.includes(p) ? dot(...px(p), 6.5, ONE, '#fff', 2) : dot(...px(p), 6, '#fff', ONE); grips[i].put(...px(p)); });
        nums.innerHTML = `<p class="sf-one"><span class="q-num">${num(c, 2)}</span>${L('one secret for all, half the band', '大家共享一个秘密，橡皮筋的一半')}</p><p><span class="q-num">${num(w, 2)}</span>${L('a separate secret for every pair', '每两人各有一个秘密')}</p>`;
        note.innerHTML = half ? L('An even triangle: one shared secret costs exactly half of three separate ones.', '等边三角形：一个共享的秘密，正好是三个两两秘密的一半价钱。') : P.length === 2 ? L('For two people, the price is the distance between them.', '只有两个人时，价格就是他们之间的距离。') : inside > 0 ? L(`${inside > 1 ? `The ${inside} people` : 'The person'} inside the band ${inside > 1 ? 'join' : 'joins'} for free. Drag anyone.`, `橡皮筋里面的 ${inside} 个人免费加入。拖动任何一个人试试。`) : L('Everyone holds up the band. Drag somebody inside and they join for free.', '每个人都撑着橡皮筋。把谁拖到里面，谁就免费加入。');
      } else {
        const q = M.plan(r, t, eta), ok = q.least > 1e-9, gain = q.profit > 1e-9, teams = r > 3 ? L('a C', 'C') : 'C';
        const rows = [[L(`A and ${teams} check B`, 'A 和 C 检查 B'), q.gapB, x => x.to === 'B'], [L(`B and ${teams} check A`, 'B 和 C 检查 A'), Math.min(...q.tests.filter(x => x.from[0] === 'B').map(x => x.gap)), x => x.from[0] === 'B']]; if (r > 3) rows.push([L('two Cs check A', '两个 C 检查 A'), Math.min(...q.tests.filter(x => typeof x.from[0] === 'number').map(x => x.gap)), x => typeof x.from[0] === 'number']); shown = Math.min(shown, rows.length);
        s += [-6, 6].map((d, i) => seg(px([i * (1 + eta), 0])[0] + d, oy, px([i * (1 + eta), 0])[0] + d, oy + u, TWO, 2.5)).join('');
        let bill = L('Tap a check to see how its slack is worked out.', '点一项检查，看余量怎么算。');
        if (shown) { const x = q.tests.filter(rows[shown - 1][2]).sort((a, b) => a.gap - b.gap)[0], ys = q.Z.map(p => p[1]), G = x.from[0] === 'A' ? [[...q.A, q.Z[x.from[1]]], q.B] : x.from[0] === 'B' ? [[...q.B, q.Z[x.from[1]]], q.A] : [x.from.map(i => q.Z[i]), x.from.map(i => [0, ys[i]])], pr = [M.price(G[0]), M.price(G[1]), M.price([...G[0], ...G[1]])]; s += loop(G[0], INK, 1.5, '4 3', 'rgba(40,40,40,.05)') + loop(G[1], INK, 3) + loop([...G[0], ...G[1]], ONE, 2); bill = `${num(pr[0], 3)} + ${num(pr[1], 3)} − ${num(pr[2], 3)} = ${signed(x.gap, 3)}`; } else s += loop([...q.A, ...q.B, ...q.Z], ONE, 2);
        if (r > 3) s += seg(...px([t, 0]), ...px([t, 1]), LINE); const tag = (p, n, dx) => { const [x, y] = px(p); s += dot(x, y, 6.5, INK, '#fff', 2) + word(x + dx, y, n, { ink: INK, w: 500, size: 14, halo: 1 }); };
        q.A.forEach(p => tag(p, 'A', -18)); q.B.forEach(p => tag(p, 'B', 18)); q.Z.forEach(p => tag(p, 'C', r > 4 ? 15 : 16)); bEta.put(...px([1 + eta, .5]), 40, u); bT.put(...px([t, .5]), 36, u - 30);
        nums.innerHTML = `<p class="sf-one"><span class="q-num">${num(q.total, 3)}</span>${L('one secret for everyone', '大家共享一个秘密')}</p><p class="sf-two"><span class="q-num">1 + 1</span>${L('A’s own and B’s own', 'A 自己的和 B 自己的')}</p><p><span class="q-num">${num(q.profit, 3)}</span>${L('profit', '利润')}</p>`;
        note.innerHTML = gain && ok ? L('<b>It works.</b> There is a profit, and every check has slack.', '<b>可行。</b>有利润，每项检查也都有余量。') : ok ? L('<b>No profit.</b> The checks have slack, but B is exactly one step from A.', '<b>没有利润。</b>检查都有余量，但 B 离 A 正好一步。') : gain ? L(`<b>Too greedy.</b> There is a profit, but one of the checks has no slack left.`, '<b>太贪了。</b>有利润，可是有一项检查没有余量了。') : L('<b>No profit, and no slack either.</b>', '<b>没有利润，也没有余量。</b>');
        const focus = checks.contains(document.activeElement) ? [...checks.querySelectorAll('button')].indexOf(document.activeElement) : -1;
        checks.replaceChildren(...rows.map(([name, v], i) => { const b = button(`<span>${name}</span><b>${L('slack ', '余量 ')}${signed(v, 3)}</b><em>${v > 1e-9 ? L('fine', '可以') : L('fails', '不行')}</em>`, () => { shown = shown === i + 1 ? 0 : i + 1; tell(); }, v > 1e-9 ? '' : 'bad'); b.setAttribute('aria-pressed', shown === i + 1); return b; }), el('p', 'q-label', bill)); if (focus >= 0) checks.querySelectorAll('button')[focus].focus();
        chart();
      }
      pic.innerHTML = svg(W, H, s, L('A rubber band pulled tight around people on a plane', '平面上的人，外面绷着一根橡皮筋'));
    }
    // every layout at once: below the line there is slack, above zero there is profit
    function chart() {
      const w = mw(), e = ETA[r], X = v => 24 + v * w, Y = v => 8 + mh - v / e * mh; if (w < 50) return; const E = edges[r] || (edges[r] = range(81).map(i => { const x = .01 + .99 * i / 80; return [x, M.widest(r, x, e)]; })), g = .5 / (r - 1);
      let s = `<path d="M${X(E[0][0]).toFixed(1)} ${Y(0)}L${E.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L')}L${X(1)} ${Y(0)}Z" fill="${ONE}" fill-opacity=".1" stroke="${ONE}" stroke-width="1"/>` + seg(X(0), Y(0), X(1), Y(0), '#a5a29e') + seg(X(0), Y(0), X(0), Y(e), '#a5a29e');
      const [mx, my] = E.reduce((a, b) => b[1] > a[1] ? b : a); s += (r === 3 ? word(X(.62), Y(my * .16), L('works', '可行'), { ink: ONE }) : word(X(mx) + 10, Y(my * .6), L('works', '可行'), { ink: ONE, at: 'start' })) + dot(X(g), Y(g * g / 4), 3.5, '#fff', INK, 1.25) + dot(X(t), Y(eta), 6.5, INK, '#fff', 2) + word(X(.5), Y(0) + 13, L('C moves towards B →', 'C 向 B 靠近 →')) + `<g transform="translate(12 ${Y(e / 2)}) rotate(-90)">${word(0, 0, L('walls part →', '两墙拉开 →'))}</g>`;
      mapPic.innerHTML = svg(map.clientWidth, mh + 32, s, L('Every layout: the shaded ones have both profit and slack. The small ring is the paper’s.', '所有布局：有底色的既有利润又有余量，小圆圈是论文的布局。')); bMap.put(X(t), Y(eta));
    }
    sized(body, setup); setup();
    return o => { mode = o.mode; shown = 0; if (o.points) P = o.points.map(p => p.slice()); if (o.r) { r = o.r; t = o.t; eta = o.eta; } setup(); };
  });

  // ================================================================ 7. comparing two names
  build('sf-names', body => {
    let b = 3, x = 5, y = 3, g = .5, sel = 0, digits = 100, W = 0; const note = say(), names = el('div', 'sf-names'), rings = el('div', 'sf-rings'), bill = el('div', 'sf-side'), about = el('p', 'q-say'), box = el('div', 'sf-plot'); about.setAttribute('role', 'status'); const bin = v => v.toString(2).padStart(b, '0');
    const len = tabs(L('Length of the names', '名字长度'), [[2, L('2 digits', '2 位')], [3, L('3 digits', '3 位')], [4, L('4 digits', '4 位')]], b, v => { b = v; x &= (1 << b) - 1; y &= (1 << b) - 1; if (x === y) y ^= 1; sel = 0; tell(); }), slack = slider(L('Slack', '余量'), -.1, .5, .02, g, v => (v < -.001 ? '−' : '') + Math.abs(v).toFixed(2), v => { g = Math.abs(v) < .001 ? 0 : v; plot(); });
    const two = el('div', 'sf-two-up wide'), left = el('div'); left.append(rings); bill.append(about, box, slack); two.append(left, bill); body.append(len, names, note, two);
    body.append(more(L('The bill in numbers', '账单的数字'), table([L('Slack', '余量'), ...[10, 100, 400].map(n => L(`${n} digits`, `${n} 位`))], [.5, .1, 0, -.1].map(v => { const c = M.billCurve(v, 400); return [v < 0 ? '−' + -v : v, ...[10, 100, 400].map(n => c[n].toFixed(2))]; })) + label(L('With slack 0 the bill still climbs, but only like the logarithm of the length.', '余量为 0 时账单仍然在涨，不过只像长度的对数那样慢。'))));
    function tell(focus) {
      const n = (1 << b) - 1, N = n + 1, wrong = M.falseMatches(x, y, b);
      if (sel) { const p = sel, same = M.pairName(x, p) === M.pairName(y, p); note.innerHTML = L(`Pairing ${b1(bin(p))} joins ${bin(x)} to ${bin(x ^ p)} and ${bin(y)} to ${bin(y ^ p)}. ${same ? 'Same pair, so it says “equal”.' : 'Different pairs, so it says “different”.'}`, `配对 ${b1(bin(p))} 把 ${bin(x)} 和 ${bin(x ^ p)} 连在一起，把 ${bin(y)} 和 ${bin(y ^ p)} 连在一起。${same ? '是同一对，所以它说“一样”。' : '不是同一对，所以它说“不同”。'}`); }
      else note.innerHTML = x === y ? L(`The same name twice, and all ${n} pairings say so.`, `两个名字一样，${n} 种配对全都这么说。`) : L(`Two different names. Exactly ${b1('one')} of the ${n} pairings puts them together: ${b1(bin(wrong[0]))}, the digits where they differ.`, `两个不同的名字。${n} 种配对里正好有${b1('一种')}把它们放在一起：${b1(bin(wrong[0]))}，也就是它们不同的那几位。`);
      names.replaceChildren(...[x, y].map((v, i) => { const row = el('div', i ? 'sf-two' : '', `<span>${L(`Name ${i + 1}`, `名字 ${i + 1}`)}</span>`); [...bin(v)].forEach((d, j) => { const q = button(d, () => { const m = 1 << (b - 1 - j); if (i) y ^= m; else x ^= m; sel = 0; tell([i, j]); }, ''); q.setAttribute('aria-label', L(`Name ${i + 1}, digit ${j + 1} is ${d}. Press to flip it`, `名字 ${i + 1} 第 ${j + 1} 位是 ${d}，按下翻转`)); row.append(q); }); return row; })); if (focus) names.children[focus[0]].querySelectorAll('button')[focus[1]].focus();
      const S = 120, R = 44, at = v => { const a = (v + .5) * 2 * Math.PI / N - Math.PI / 2; return [S / 2 + R * Math.cos(a), S / 2 + R * Math.sin(a)]; }, chord = (v, p, ink, w) => { const [a, c] = at(v), [d, e] = at(v ^ p); return `<path d="M${a.toFixed(1)} ${c.toFixed(1)}L${d.toFixed(1)} ${e.toFixed(1)}" stroke="${ink}" stroke-width="${w}"/>`; };
      rings.style.setProperty('--n', b === 4 ? 5 : b === 3 ? 4 : 3); const had = [...rings.children].indexOf(document.activeElement);
      rings.replaceChildren(...range(n).map(i => {
        const p = i + 1, same = M.pairName(x, p) === M.pairName(y, p); let s = dot(S / 2, S / 2, R, 'none', HAIR, 1); for (let v = 0; v < N; v++) if (v < (v ^ p) && ![x, y, x ^ p, y ^ p].includes(v)) s += chord(v, p, '#c9c6c2', 1);
        s += same ? chord(x, p, ONE, 4) : chord(x, p, ONE, 2) + chord(y, p, TWO, 2); for (let v = 0; v < N; v++) s += v === x || v === y ? '' : dot(...at(v), 2.5, '#a5a29e'); s += dot(...at(x), 5.5, ONE, '#fff', 1.5); if (x !== y) s += dot(...at(y), 4.5, '#fff', TWO, 2.5);
        const q = button(`<svg viewBox="4 4 112 112" aria-hidden="true">${s}</svg><span>${bin(p)}</span><em>${same ? L('same pair', '同一对') : ''}</em>`, () => { sel = sel === p ? 0 : p; tell(); }, same ? 'same' : ''); q.setAttribute('aria-pressed', sel === p); q.setAttribute('aria-label', L(`Pairing ${bin(p)}: ${same ? 'same pair' : 'different pairs'}`, `配对 ${bin(p)}：${same ? '同一对' : '不同对'}`)); return q;
      })); if (had >= 0 && rings.children[had]) rings.children[had].focus();
    }
    function plot() {
      const H = 210, l = 26, rr = 10, top = 10, low = 34, X = v => l + v / 100 * (W - l - rr), Y = v => H - low - v / 16 * (H - top - low), c = M.billCurve(g, 400), zero = M.billCurve(0, 100); if (!W) return;
      about.innerHTML = g > 0 ? L(`<b>What a comparison costs.</b> With slack the bill levels off: ${b1(c[digits].toFixed(2))} for ${digits} digits, ${c[400].toFixed(2)} for 400.`, `<b>比较一次要花多少。</b>有余量，账单会变平：${digits} 位是 ${b1(c[digits].toFixed(2))}，400 位是 ${c[400].toFixed(2)}。`) : L(`<b>What a comparison costs.</b> Without slack it keeps climbing: ${b1(c[digits].toFixed(2))} for ${digits} digits, ${c[400].toFixed(2)} for 400.`, `<b>比较一次要花多少。</b>没有余量，就一直涨：${digits} 位是 ${b1(c[digits].toFixed(2))}，400 位是 ${c[400].toFixed(2)}。`);
      const path = (q, ink, w, d) => `<path d="M${q.slice(0, 101).map((v, i) => X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('L')}" fill="none" stroke="${ink}" stroke-width="${w}"${d ? ` stroke-dasharray="${d}"` : ''}/>`; let s = ''; for (const v of [0, 5, 10, 15]) s += seg(l, Y(v), W - rr, Y(v), v ? HAIR : LINE) + word(l - 8, Y(v), v, { at: 'end' }); for (const v of [0, 50, 100]) s += word(X(v) - (v === 100 ? 8 : 0), H - low + 13, v); s += word((l + W - rr) / 2, H - 7, L('digits in the names', '名字的位数'));
      if (g !== 0) s += path(zero, '#a5a29e', 1.25, '3 3') + word(X(100), Y(zero[100]) + (g > 0 ? -12 : 13), L('slack 0', '余量 0'), { at: 'end', halo: 1 }); s += path(c, ONE, 2) + dot(X(digits), Y(c[digits]), 5, ONE, '#fff', 2); box.innerHTML = svg(W, H, s, L(`Cost against length for slack ${g.toFixed(2)}`, `余量 ${g.toFixed(2)} 时价格随长度的变化`));
      box.at = cx => { digits = Math.round(clamp((cx - l) / (W - l - rr)) * 99) + 1; plot(); };
    }
    const read = e => box.at && box.at(e.clientX - box.getBoundingClientRect().left); box.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) read(e); }); box.addEventListener('click', read);
    sized(box, w => { W = w; plot(); }); tell();
    return o => { b = o.b; x = o.x; y = o.y; sel = 0; len.set(b); if (o.slack != null) { g = o.slack; slack.set(g); digits = 100; } tell(); plot(); };
  });

  // Links in the text set up a figure and scroll to it.
  document.addEventListener('click', e => { const a = e.target.closest('a.act[href^="#sf-"]'); if (!a) return; e.preventDefault(); const id = a.getAttribute('href').slice(1), f = document.getElementById(id); f.begin(); built[id].then(() => { f.jump(JSON.parse(a.dataset.go)); f.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); }); });
})();
