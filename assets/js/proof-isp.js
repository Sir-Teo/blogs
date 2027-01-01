/* "A machine that leaves nothing in place": the drawings, the words in them, and the links in the text that drive them.
   The arithmetic is in proof-isp-core.js. Every figure is one SVG, redrawn only when something in it changes. */
(function () {
  'use strict';
  const C = window.ProofIsp; if (!C || !document.getElementById('isp-hoop')) return;
  const zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => zh ? cn : en, still = matchMedia('(prefers-reduced-motion: reduce)');
  const INK = '#282828', GREY = '#a5a29e', LINE = '#dedcd8', HAIR = '#eeece9', BLUE = '#0155bf', RED = '#c2500a', PALE = '#dbe7f6';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), TAU = Math.PI * 2;
  const num = (x, d = 2) => x.toFixed(d).replace(/^-(0(\.0+)?)$/, '$1').replace('-', '−'), big = n => n.toLocaleString('en-US'), r1 = x => Math.round(x * 10) / 10;

  // ---- Parts of a page ------------------------------------------------------
  function el(tag, props = {}, ...kids) {
    const e = document.createElement(tag);
    for (const k in props) { const v = props[k]; if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'click') e.addEventListener('click', v); else if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); }
    e.append(...kids.filter(Boolean)); return e;
  }
  const button = (text, click, cls = 'q-btn') => el('button', { type: 'button', class: cls, click }, text), bar = (...kids) => el('div', { class: 'q-bar' }, ...kids);
  const more = (title, ...kids) => el('details', { class: 'q-more' }, el('summary', {}, title), ...kids.map(k => typeof k === 'string' ? el('p', { html: k }) : k));
  const table = (head, rows) => `<table class="q-table"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  function tabs(label, items, pick) {
    const all = items.map(([id, text]) => [id, el('button', { type: 'button', click: () => pick(id) }, text)]), box = el('div', { class: 'q-tabs', role: 'group', 'aria-label': label }, ...all.map(b => b[1]));
    box.set = id => all.forEach(([k, b]) => b.setAttribute('aria-pressed', k === id)); return box;
  }
  function range(label, min, max, show, fn) {
    const out = el('b'), input = el('input', { type: 'range', min, max, step: 1, 'aria-label': label }), box = el('label', { class: 'q-slide' }, el('span', {}, label), input, out);
    steady(input); box.set = v => { input.value = v; out.textContent = show(+v); input.setAttribute('aria-valuetext', show(+v)); }; box.max = m => { input.max = m; };
    input.addEventListener('input', () => { box.set(input.value); fn(+input.value); }); return box;
  }
  // A finger that lands on a slider while scrolling the page must not move it. Only a tap or a sideways drag counts.
  function steady(input) {
    let hand = null; const send = v => { input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); };
    input.addEventListener('pointerdown', e => { hand = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY, old: input.value, want: null, ok: false } : null; });
    input.addEventListener('pointermove', e => { if (hand && !hand.ok) { const dx = Math.abs(e.clientX - hand.x), dy = Math.abs(e.clientY - hand.y); if (dx > 7 && dx > dy * 1.3) hand.ok = true; } });
    input.addEventListener('input', e => { if (!hand || hand.ok || !e.isTrusted) return; if (hand.want === null && input.value !== hand.old) hand.want = input.value; input.value = hand.old; e.stopImmediatePropagation(); });
    input.addEventListener('pointerup', e => { const h = hand; if (h && !h.ok && h.want !== null && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 8) { hand = null; send(h.want); } else if (h && !h.ok) setTimeout(() => { if (hand === h) hand = null; }, 80); else hand = null; });
    input.addEventListener('pointercancel', () => { const h = hand; if (h && !h.ok) { input.value = h.old; setTimeout(() => { if (hand === h) { input.value = h.old; hand = null; } }, 400); } else hand = null; });
  }
  // The sentence that says what is on show. Screen readers hear it once it has stopped changing.
  function speaker() {
    const say = el('p', { class: 'q-say' }), heard = el('span', { class: 'q-sr', role: 'status' }); let timer = 0;
    return { say, heard, set(text) { if (say.textContent === text) return; const first = !say.textContent; say.textContent = text; clearTimeout(timer); if (!first) timer = setTimeout(() => { heard.textContent = text; }, 900); } };
  }
  // A drawing. draw(width) returns its height and its marks.
  function picture(label, draw) {
    const host = el('div', { class: 'isp-pic' }), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label); host.append(svg);
    let w = 0, asked = 0, run = 0;
    const paint = () => { asked = 0; if (!w) return; const [h, marks] = draw(w); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.style.height = h + 'px'; svg.innerHTML = marks; }, kick = () => { asked = asked || requestAnimationFrame(paint); };
    new ResizeObserver(() => { const n = Math.round(host.clientWidth); if (n && n !== w) { w = n; paint(); } }).observe(host);
    return {
      host, kick, stop: () => { run++; },
      // step(t) for t from 0 to 1 over ms milliseconds. A new move takes over from the one before.
      move(ms, step, done) { const me = ++run, t0 = performance.now(); if (still.matches || !ms) { step(1); kick(); if (done) done(); return; } (function tick() { if (me !== run) return; const t = clamp((performance.now() - t0) / ms); step(t); paint(); if (t < 1) requestAnimationFrame(tick); else if (done) done(); })(); },
      at: e => { const b = host.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    };
  }
  // A handle: a drawn mark that can be dragged, and moved with the arrow keys. Everything around it still scrolls the page.
  function handle(pic, label, [min, max], drag, key, end = () => {}) {
    const g = el('div', { class: 'isp-grip', role: 'slider', tabindex: 0, 'aria-label': label, 'aria-valuemin': min, 'aria-valuemax': max }); let on = false; pic.host.append(g);
    g.addEventListener('pointerdown', e => { if (e.button) return; on = true; g.setPointerCapture(e.pointerId); }); g.addEventListener('pointermove', e => { if (on) drag(...pic.at(e)); });
    for (const n of ['pointerup', 'pointercancel']) g.addEventListener(n, () => { if (on) { on = false; end(); } });
    g.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); key(d * (e.shiftKey ? 5 : 1)); } });
    return { put(x, y) { g.style.transform = `translate(${r1(x)}px,${r1(y)}px)`; }, show(v) { g.hidden = !v; }, now(v, text) { g.setAttribute('aria-valuenow', v); g.setAttribute('aria-valuetext', text); } };
  }

  // ---- Marks ----------------------------------------------------------------
  const line = (a, b, c, d, ink = LINE, w = 1, rest = '') => `<line x1="${r1(a)}" y1="${r1(b)}" x2="${r1(c)}" y2="${r1(d)}" stroke="${ink}" stroke-width="${w}" ${rest}/>`;
  const path = (d, ink = LINE, w = 1, rest = '') => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${rest}/>`;
  const dot = (a, b, r, fill, ink = 'none', w = 1.5, rest = '') => `<circle cx="${r1(a)}" cy="${r1(b)}" r="${r1(r)}" fill="${fill}" stroke="${ink}" stroke-width="${w}" ${rest}/>`;
  const word = (text, a, b, cls = '', align = 'middle') => `<text x="${r1(a)}" y="${r1(b)}" class="${cls}" text-anchor="${align}">${text}</text>`;
  const block = (a, b, w, h, fill, r = 0) => `<rect x="${r1(a)}" y="${r1(b)}" width="${r1(Math.max(0, w))}" height="${r1(Math.max(0, h))}" rx="${r}" fill="${fill}"/>`;
  function arrow(a, b, c, d, ink = GREY, w = 1, head = 4) {
    const n = Math.hypot(c - a, d - b) || 1, u = (c - a) / n, v = (d - b) / n, p = c - u * head, q = d - v * head, s = head * .62;
    return path(`M${r1(a)} ${r1(b)}L${r1(c)} ${r1(d)}M${r1(p - v * s)} ${r1(q + u * s)}L${r1(c)} ${r1(d)}L${r1(p + v * s)} ${r1(q - u * s)}`, ink, w);
  }

  const make = {};

  // ---- 1. Which line does the machine keep? ---------------------------------
  make['isp-hoop'] = body => {
    const S = { kind: 'stretch', twist: 12, a: -0.62, oval: false, found: false, seen: [], M: C.machine('stretch', 12) }, out = speaker();
    const kinds = tabs(L('What the machine does first', '机器先做什么'), [['stretch', L('Stretch', '拉伸')], ['shear', L('Shear', '错切')], ['grow', L('Grow', '放大')]], k => change({ kind: k }, true));
    const twist = range(L('Then twist', '再扭转'), 0, 90, v => v + '°', v => change({ twist: v }));
    const show = button('', () => { const k = lines(); if (k.length) aim((k.find((l, i) => !S.seen[i]) || k[0]).at);  else { S.oval = true; tell(); } }, 'q-go'), numbers = el('p');
    const every = () => C.kept(S.M) === 'all', lines = () => every() ? [] : C.kept(S.M);
    const off = () => { let best = null; lines().forEach((l, i) => { const d = Math.abs(Math.atan(Math.tan(S.a - l.at))); if (!best || d < best.d) best = { ...l, d, i }; }); return best; };
    const sent = (x, y, m = S.M) => [m[0] * x + m[1] * y, m[2] * x + m[3] * y];
    const turned = () => { const v = [Math.cos(S.a), Math.sin(S.a)], w = sent(...v); return Math.atan2(v[0] * w[1] - v[1] * w[0], v[0] * w[0] + v[1] * w[1]) * 180 / Math.PI; };
    function aim(a) { const from = S.a, to = a + Math.round((S.a - a) / Math.PI) * Math.PI; pic.move(400, t => { S.a = mix(from, to, ease(t)); tell(t < 1); }); }
    function change(o, slow) { const from = S.M; Object.assign(S, { oval: false, found: false, seen: [] }, o); const to = C.machine(S.kind, S.twist); kinds.set(S.kind); twist.set(S.twist); pic.move(slow ? 450 : 0, t => { S.M = t < 1 ? from.map((v, i) => mix(v, to[i], ease(t))) : to; tell(t < 1); }); }
    // passing: the arrow or the machine is still on its way, so a line it happens to cross doesn't count as found
    function tell(passing) {
      const k = lines(), b = off(), t = Math.round(Math.abs(turned())), hit = b && b.d < 0.02, o = C.loop(S.M); if (hit && !passing) S.seen[b.i] = true;
      const other = !hit || k.length < 2 || S.found ? '' : S.seen[1 - b.i] ? L(' That’s both of them.', '两条都找到了。') : L(' There is one more. Can you find it?', '这样的线还有一条，你能找到吗？');
      out.set(every() ? L('This machine keeps every line. Each arrow gets longer, and none of them turns.', '这台机器把每条线都留在原位：箭头都变长，没有一个转向。')
        : S.oval && o ? L(`No straight line stays, but this oval does. The machine lands it exactly on a copy of itself, ${num(o.factor)} times the size. Drag the point around it.`, `直线一条都留不下，但这个椭圆可以。机器把它正好送到它自己的缩放版上，大小是 ${num(o.factor)} 倍。可以拖着点绕一圈。`)
          : !k.length ? L(`Twisted this far, the machine turns every arrow. This one turns by ${t}°. Is anything left?`, `扭到这个程度，每个箭头都会转向，这一个转了 ${t}°。还有什么能留下吗？`)
            : hit ? L(`This arrow doesn’t turn. The machine makes it ${num(b.factor)} times as long and leaves it on its own line.`, `这个箭头没有转向。机器把它变成 ${num(b.factor)} 倍长，它还在自己那条线上。`) + other
              : L(`The machine turns your arrow by ${Math.max(1, t)}°. Drag the blue dot until it doesn’t turn at all.`, `机器把你的箭头转了 ${Math.max(1, t)}°。拖动蓝点，直到箭头一点也不转。`));
      show.textContent = k.length ? S.seen.filter(Boolean).length === 1 && k.length > 1 ? L('Show me the other one', '看看另一条') : L('Show me a line that stays', '找一条留下的线') : L('Show me what stays', '看看什么留下了'); show.disabled = every();
      const [p, q, r, s] = S.M, term = (v, x) => (v < -0.004 ? ' − ' : ' + ') + num(Math.abs(v)) + x;
      numbers.innerHTML = L('The arrow (x, y) goes to ', '箭头 (x, y) 被送到 ') + `<b>(${num(p)}x${term(q, 'y')}, ${num(r)}x${term(s, 'y')})</b>` + L('. ', '。') + (every() ? '' : k.length ? L('Lines that stay: ', '留下的线：') + k.map(l => L(`at ${num(l.at * 180 / Math.PI, 1)}°, stretched ×${num(l.factor)}`, `${num(l.at * 180 / Math.PI, 1)}° 方向，伸缩 ×${num(l.factor)}`)).join(L('; ', '；')) + L('.', '。') : o ? L(`No line stays. The oval is scaled by ${num(o.factor)} and moved ${Math.round(Math.abs(o.phase) * 180 / Math.PI)}° around itself: together, one complex number.`, `没有直线留下。椭圆放大 ${num(o.factor)} 倍，并沿自身转过 ${Math.round(Math.abs(o.phase) * 180 / Math.PI)}°，合起来就是一个复数。`) : '');
      grip.now(Math.round(((S.a * 180 / Math.PI) % 360 + 360) % 360), out.say.textContent); pic.kick();
    }
    let G = {};
    const pic = picture(L('A flat grid pulled out of shape by the machine, a blue arrow you can turn, and a black arrow showing where the machine sends it.', '被机器拉变形的平面网格，一个可以转动的蓝色箭头，和表示机器把它送到哪里的黑色箭头。'), w => {
      const h = Math.min(w, 470), R = h / 2 - 4, X = w / 2, Y = h / 2, on = (x, y) => { const p = sent(x, y); return [X + p[0] * R, Y - p[1] * R]; }; G = { X, Y, R }; let g = '';
      for (let i = -14; i <= 14; i++) { const p = i / 5, ink = i ? HAIR : '#cfccc7'; g += line(...on(p, -3), ...on(p, 3), ink) + line(...on(-3, p), ...on(3, p), ink); }
      let s = `<clipPath id="isp-disc"><circle cx="${X}" cy="${Y}" r="${R}"/></clipPath><g clip-path="url(#isp-disc)">${g}</g>`;
      const k = lines(), o = S.oval && !k.length && !every() && C.loop(S.M);
      k.forEach((l, i) => { if (!S.found && !S.seen[i]) return; const c = Math.cos(l.at) * R, q = Math.sin(l.at) * R; s += line(X - c, Y + q, X + c, Y - q, BLUE, 1.5, 'stroke-dasharray="2 4"'); });
      if (o) {
        const z = Math.min(0.72, 0.94 / o.factor), ring = f => { let d = ''; for (let i = 0; i <= 72; i++) { const [a, b] = o.at(i * TAU / 72); d += (i ? 'L' : 'M') + r1(X + a * f * R) + ' ' + r1(Y - b * f * R); } return d; }, a = o.at(S.a), b = o.at(S.a + o.phase), p = [X + a[0] * z * R, Y - a[1] * z * R], q = [X + b[0] * z * o.factor * R, Y - b[1] * z * o.factor * R];
        s += path(ring(z * o.factor), INK, 1.5) + path(ring(z), BLUE, 2) + arrow(...p, ...q, GREY, 1, 5) + dot(...q, 4.5, INK) + dot(...p, 8, BLUE) + word(L('yours', '你的'), p[0] + (p[0] < X ? -14 : 14), p[1] + 4, 'one', p[0] < X ? 'end' : 'start') + word(L('after', '之后'), q[0] + (q[0] < X ? 14 : -14), q[1] - (q[1] > Y ? 8 : -16), 'k', q[0] < X ? 'start' : 'end'); grip.put(...p);
      } else {
        const r = 0.6, v = [Math.cos(S.a), Math.sin(S.a)], p = [X + v[0] * r * R, Y - v[1] * r * R], q = on(v[0] * r, v[1] * r), t = turned() * Math.PI / 180, e = .24 * R, B = Math.abs(t) > 0.02;
        if (B) s += `<path d="M${X} ${Y}L${r1(X + v[0] * e)} ${r1(Y - v[1] * e)}A${e} ${e} 0 0 ${t > 0 ? 0 : 1} ${r1(X + Math.cos(S.a + t) * e)} ${r1(Y - Math.sin(S.a + t) * e)}Z" fill="${PALE}"/>`;
        s += arrow(X, Y, ...q, INK, 1.75, 9) + line(X, Y, ...p, BLUE, 2.5) + dot(...p, 8, BLUE); grip.put(...p);
        const side = (pt, other, text, cls) => { const m = Math.hypot(pt[0] - X, pt[1] - Y) || 1, ux = (pt[0] - X) / m, uy = (pt[1] - Y) / m, cross = ux * (other[1] - Y) - uy * (other[0] - X), f = cross > 0 ? 1 : -1; return word(text, clamp(pt[0] + uy * f * 26, 34, w - 34), clamp(pt[1] - ux * f * 20 + 4, 12, h - 4), cls); };
        s += side(p, q, L('yours', '你的'), 'one') + side(q, p, L('after', '之后'), 'k');
      }
      return [h, s + dot(X, Y, 3, INK)];
    });
    const grip = handle(pic, L('Direction of your arrow, in degrees', '你的箭头的方向，单位为度'), [0, 359], (x, y) => { pic.stop(); let a = Math.atan2(G.Y - y, x - G.X); const o = S.oval && C.loop(S.M); if (o) { let best = 9; for (let i = 0; i < 180; i++) { const p = o.at(i * TAU / 180), d = Math.cos(a) * p[1] - Math.sin(a) * p[0], n = Math.cos(a) * p[0] + Math.sin(a) * p[1]; const m = Math.abs(Math.atan2(d, n)); if (m < best) { best = m; S.a = i * TAU / 180; } } } else S.a = a; tell(true); }, d => { pic.stop(); S.a += d * Math.PI / 180; tell(); }, () => { const b = off(); if (b && b.d < 0.07 && !S.oval) aim(b.at); else tell(); });
    body.append(el('div', { class: 'isp-two' }, pic.host, el('div', { class: 'isp-side' }, out.say, out.heard, kinds, twist, bar(show))), more(L('The numbers', '具体数字'), numbers)); change({});
    return o => { change({ kind: o.kind || S.kind, twist: o.twist ?? S.twist, oval: !!o.loop }); if (o.found && lines().length) { S.found = true; aim(lines()[0].at); } if (o.angle !== undefined) aim(o.angle * Math.PI / 180); };
  };

  // ---- 2. A chain: the kept arrow runs away, the rooms stay ------------------
  make['isp-pegs'] = body => {
    const END = 61, S = { n: 8, wall: 0, load: [], t: 0, gap: 0 }, out = speaker(), endless = () => S.n === END;
    const len = range(L('Dots', '点数'), 3, END, v => v === END ? '∞' : String(v), v => set({ n: v }));
    const push = button(L('Push', '推一下'), () => shove(), 'q-go'), forever = button('', () => set({ n: endless() ? 8 : END })), wall = button('', () => set({ wall: S.wall ? 0 : 4 }));
    const seed = () => { S.t = 0; S.load = []; [1, .5, .22].forEach((v, j) => { S.load[(S.wall || 0) + j] = v; }); }, live = () => S.load.some((v, j) => v && (endless() ? j < G.seen : j < S.n));
    let G = { seen: 30 };
    function shove(times = 1) { if (S.t) { S.load.unshift(0); S.t = 0; } if (!live()) { seed(); tell(); return; } pic.move(320, t => { S.t = ease(t); }, () => { S.load.unshift(0); S.t = 0; tell(); if (times > 1 && !still.matches) shove(times - 1); }); }
    function set(o) { pic.stop(); if (o.n !== undefined) S.n = o.n === 'inf' ? END : o.n; if (o.wall !== undefined) S.wall = o.wall; S.wall = Math.min(S.wall, S.n - 1); seed(); const from = S.gap, w = pic.host.clientWidth; tell(); if (w && from) { const to = gapFor(w); pic.move(o.n !== undefined && Math.abs(to - from) > 1 ? 350 : 0, t => { S.gap = mix(from, to, ease(t)); }, () => { S.gap = 0; pic.kick(); if (o.push) shove(w < 560 ? 3 : 6); }); } }
    const gapFor = w => endless() ? (w < 560 ? 30 : 44) : Math.min(120, (w - 44) / (S.n - 1));
    function tell() {
      out.set(S.wall ? L(`Push as often as you like: nothing that starts to the right of the wall ever crosses back. So everything to its right is a room.${S.wall === S.n - 1 ? '' : ' Drag the wall and there is another.'}`, `随便推多少次，从墙右边出发的东西都不会回到左边。所以墙右边的一切就是一个房间。${S.wall === S.n - 1 ? '' : '把墙拖到别处，又是一个。'}`)
        : endless() ? L('The row never ends, so there is no last dot, and no arrow that is kept.', '这一排没有尽头，所以没有最后一个点，也就没有留在原位的箭头。')
          : L(`With ${S.n} dots, one line is kept: a load on the last dot alone. A push leaves nothing of it, and nothing is still on the line.`, `有 ${S.n} 个点时，有一条线留在原位：只在最后一个点上放东西。推一下就归零，而零还在这条线上。`));
      len.set(S.n); forever.textContent = endless() ? L('Back to 8', '回到 8 个') : L('Endless', '无穷长'); wall.textContent = S.wall ? L('Remove the wall', '拆掉墙') : L('Put up a wall', '立一道墙'); wall.setAttribute('aria-pressed', !!S.wall);
      grip.now(S.wall, L(`wall after dot ${S.wall}`, `墙在第 ${S.wall} 个点之后`)); grip.show(S.wall); pic.kick();
    }
    const pic = picture(L('A row of numbered dots joined by arrows pointing right. A push moves every load one dot along.', '一排编了号的点，由向右的箭头相连。推一下，所有东西都前进一个点。'), w => {
      const h = 156, y = 88, x0 = 22, gap = S.gap || (S.gap = gapFor(w)), X = j => x0 + j * gap, count = endless() ? Math.ceil((w - x0) / gap) + 1 : S.n, r = clamp(gap * .16, 2.2, 5), full = clamp(gap * .26, 4, 13); G = { x0, gap, y, seen: count }; let s = '';
      const fade = j => endless() ? clamp((w - 6 - X(j)) / (w * .22)) : 1, last = X(count - 1);
      if (S.wall) s += (endless() ? `<linearGradient id="isp-on"><stop offset=".7" stop-color="${PALE}"/><stop offset="1" stop-color="#fff"/></linearGradient>` : '') + block(X(S.wall - .5), y - 34, (endless() ? w : last + 16) - X(S.wall - .5), 80, endless() ? 'url(#isp-on)' : PALE);
      for (let j = 0; j < count; j++) {
        const o = `opacity="${r1(fade(j) * 10) / 10}"`; if (X(j) > w) break;
        s += `<g ${o}>` + (j < count - 1 ? gap > 24 ? arrow(X(j) + full + 3, y, X(j + 1) - full - 3, y) : line(X(j) + r, y, X(j + 1) - r, y, GREY) : '') + dot(X(j), y, r, '#fff', GREY) + (gap > 24 || (j + 1) % (gap > 12 ? 5 : 10) === 0 || !j ? word(j + 1, X(j), y + 32) : '') + '</g>';
      }
      S.load.forEach((v, j) => { if (!v || j >= count) return; const gone = j + 1 >= count && !endless(), x = X(j + S.t * (gone ? .5 : 1)); if (x < w + 10) s += dot(x, y, full * Math.sqrt(v), BLUE, 'none', 0, `opacity="${gone ? r1(10 - 10 * S.t) / 10 : fade(j)}"`); });
      if (!S.wall && !endless()) { const a = last > w - 60; s += dot(last, y, clamp(gap * .3, 8, 17), 'none', INK, 1.5) + word(L('kept', '留在原位'), a ? last + 14 : last, y - 28, 'k', a ? 'end' : 'middle'); }
      if (S.wall) { const x = X(S.wall - .5); s += line(x, y - 46, x, y + 46, INK, 1.5) + dot(x, y - 50, 8, INK) + word(L('a room', '一个房间'), x + 18, y - 46, 'one', 'start'); grip.put(x, y - 50); }
      return [h, s];
    });
    const grip = handle(pic, L('Position of the wall', '墙的位置'), [1, 60], x => { S.wall = clamp(Math.round((x - G.x0) / G.gap + .5), 1, Math.min(S.n - 1, G.seen - 3)); pic.stop(); seed(); tell(); }, d => set({ wall: clamp(S.wall + d, 1, S.n - 1) }));
    pic.host.classList.add('isp-tap'); pic.host.addEventListener('click', e => { if (e.target.closest('.isp-grip')) return; const j = Math.round((pic.at(e)[0] - G.x0) / G.gap); if (j < 0 || j >= G.seen || !endless() && j >= S.n) return; pic.stop(); S.t = 0; S.load[j] = S.load[j] ? 0 : 1; pic.kick(); });
    body.append(pic.host, out.say, out.heard, bar(push, forever, wall, len), more(L('Why the endless row keeps no line', '为什么没有尽头的一排留不下任何线'),
      L('An arrow here is a list of numbers, one on each dot: a, b, c, … A push moves them along and puts 0 on the first dot. Suppose the line were kept. Then the pushed list 0, a, b, … would be some multiple k of the old one, so 0 = k·a, a = k·b, b = k·c and so on.', '这里的箭头就是一串数，每个点上一个：a、b、c……推一下，它们都往后移，第一个点上变成 0。假设这条线留在原位，那么推过以后的 0、a、b……就是原来那串数的某个倍数 k，也就是 0 = k·a，a = k·b，b = k·c，依此类推。'),
      L('If k is 0, the second equation gives a = 0, the third b = 0, and everything is 0. If k is not 0, the first gives a = 0, and again everything after it is 0. Only the zero arrow is left. With a last dot there is one way out: k = 0, and everything on the last dot.', '如果 k 是 0，第二个等式给出 a = 0，第三个给出 b = 0，结果全是 0。如果 k 不是 0，第一个等式给出 a = 0，后面同样全是 0。只剩下零箭头。要是有最后一个点，就有一条出路：k = 0，所有东西都放在最后一个点上。')));
    set({}); return set;
  };

  // ---- 3. Results for and against -------------------------------------------
  make['isp-hunt'] = body => {
    const HOME = L('On Hilbert space.', '在希尔伯特空间上。'), ELSE = L('On other spaces.', '在别的空间上。');
    // which way it points, solid (Hilbert space), hollow (elsewhere) or a claim, year, headline, text, where
    const E = [
      [1, 'h', L('c. 1935', '约 1935'), L('John von Neumann finds rooms', '冯·诺伊曼找到了房间'), L('He proves that compact machines, the ones closest to finite, always have a room. He never publishes it.', '他证明了紧算子（最接近有限维的那一类机器）一定有房间，但从未发表。'), HOME],
      [1, 'e', '1954', L('Aronszajn and Smith', '阿龙扎扬与史密斯'), L('Nachman Aronszajn and K. T. Smith carry the compact case over to a much wider family of spaces.', '阿龙扎扬（Nachman Aronszajn）和史密斯（K. T. Smith）把紧算子的情形推广到一大类更一般的空间。'), ELSE],
      [1, 'h', '1966', L('Bernstein, Robinson, Halmos', '伯恩斯坦、鲁滨逊、哈尔莫斯'), L('Bernstein and Robinson handle machines whose square is compact, with a strange new logic of infinitesimals. Halmos rewrites the proof in ordinary analysis in the same journal issue.', '伯恩斯坦和鲁滨逊用一套带无穷小的新奇逻辑，解决了平方为紧算子的机器。哈尔莫斯在同一期杂志上用普通分析把证明重写了一遍。'), HOME],
      [1, 'h', '1973', L('Victor Lomonosov', '洛莫诺索夫'), L('Two journal pages cover every machine that commutes with some non-zero compact one, apart from plain scaling. It is still the best-known result on the yes side.', '两页论文，一举解决了所有能和某个非零紧算子交换的机器（纯倍数除外）。直到今天，它仍是“有房间”这一边最有名的结果。'), L('On Hilbert space and beyond.', '在希尔伯特空间，也在更一般的空间上。')],
      [-1, 'e', '1975', L('Per Enflo builds the first exception', '恩弗洛造出第一个例外'), L('He announces a machine with no rooms, on a specially built space. The full paper runs to 101 pages and appears in 1987.', '他宣布造出了一台没有房间的机器，用的是专门构造的空间。完整论文有 101 页，1987 年才刊出。'), L('On another space.', '在另一个空间上。')],
      [-1, 'h', '1980', L('Four authors find a gap', '四位作者找到缺口'), L('Hadwin, Nordgren, Radjavi and Rosenthal exhibit a machine that Lomonosov’s theorem cannot reach. That doesn’t show it has no room, only that the best tool is not enough.', 'Hadwin、Nordgren、Radjavi 和 Rosenthal 给出一台洛莫诺索夫定理够不着的机器。这不说明它没有房间，只说明最好的工具还不够用。'), HOME],
      [-1, 'e', '1984', L('Charles Read', '查尔斯·里德'), L('His 65-page machine without rooms is the first in print. A year later he has one on ℓ¹, a perfectly ordinary space. Hilbert space holds out.', '他那台没有房间的机器写了 65 页，是最早正式刊出的。一年后他又在很平常的空间 ℓ¹ 上造出一台。希尔伯特空间仍然没有松动。'), ELSE],
      [1, 'h', '2008–14', L('Grivaux and Roginskaya', 'Grivaux 与 Roginskaya'), L('They bring Read’s method home to Hilbert space and get very wild machines. Later work shows that these have rooms after all.', '两人把里德的方法带回希尔伯特空间，得到一些非常狂野的机器。后来的工作表明，这些机器其实还是有房间。'), HOME],
      [1, 'e', '2011', L('Argyros and Haydon', 'Argyros 与 Haydon'), L('They build a space on which every machine has a room. So the answer depends on the space, and Hilbert space could still go either way.', '他们造出一个空间，上面的每台机器都有房间。可见答案取决于空间，希尔伯特空间两种可能都还在。'), L('On another space.', '在另一个空间上。')],
      [1, 'c', '2023', L('Per Enflo returns', '恩弗洛归来'), L('Close to 80, he posts a paper saying every machine on Hilbert space has a room. Charles Neville posts another. Both are still online, and both contradict what comes next.', '年近 80 岁的他贴出论文，说希尔伯特空间上的每台机器都有房间。Charles Neville 也贴出一篇。两篇至今都在网上，都和接下来的结果相矛盾。'), L('Claims in preprints.', '预印本里的声明。')],
      [-1, 'e', L('Sept 2026', '2026.9'), L('A neighbouring problem falls', '隔壁的问题先倒了'), L('A manuscript written by OpenAI’s AI says no to a stricter question, about rooms shared by a whole family of machines. Its own machine still has ordinary rooms.', 'OpenAI 的 AI 写出的一份手稿，否定了一个更严的问题：整整一族机器共有的房间。它那台机器本身仍有普通的房间。'), L('On Hilbert space, but a different question.', '在希尔伯特空间上，但问的是另一个问题。')],
      [-1, 'h', L('Nov 2026', '2026.11'), L('Claude builds the machine', 'Claude 造出了那台机器'), L('On 14 November an internal research model at Anthropic has a five-page construction of a machine with no rooms. It is released on 2 December with a formal proof in Lean.', '11 月 14 日，Anthropic 内部的一个研究模型写出五页构造：一台没有房间的机器。12 月 2 日公布，并附有 Lean 形式化证明。'), HOME]
    ], n = E.length; let at = 3, G = {};
    const date = el('p', { class: 'q-label' }), head = el('p', { class: 'isp-head' }), text = el('p', { class: 'q-say' }), tag = el('p', { class: 'q-label' }), back = button('←', () => go(at - 1)), next = button('→', () => go(at + 1)); back.setAttribute('aria-label', L('Earlier', '往前')); next.setAttribute('aria-label', L('Later', '往后'));
    const pic = picture(L('Twelve results in order of time. Those above the line speak for a room in every machine, those below it speak against.', '按时间排列的十二个结果。横线上方支持“每台机器都有房间”，下方反对。'), w => {
      const small = w < 700, h = small ? 176 : 196, y = h / 2, a = small ? 14 : 36, gap = (w - 2 * a) / (n - 1), X = i => a + i * gap, up = small ? 30 : 38; G = { a, gap }; let s = word(L('Every machine has a room', '每台机器都有房间'), 0, 14, 'two', 'start') + word(L('Some machine has none', '有的机器没有房间'), 0, h - 5, 'one', 'start') + line(0, y, w, y);
      E.forEach(([side, kind, year], i) => {
        const x = X(i), b = y - side * up, ink = side > 0 ? RED : BLUE, r = i === at ? 9 : 6; s += line(x, y, x, b + side * r, i === at ? ink : LINE, i === at ? 1.5 : 1) + dot(x, b, r, kind === 'h' ? ink : '#fff', ink, 1.75, kind === 'c' ? 'stroke-dasharray="3 2.4"' : '');
        if (small ? i === at : true) s += word(year, clamp(x, small ? 24 : 30, w - (small ? 24 : 30)), b - side * 20 + 4, i === at ? 'k' : '');
      });
      return [h, s];
    });
    function go(i) { at = clamp(i, 0, n - 1); const e = E[at]; date.textContent = `${e[2]}${L(' · ', ' · ')}${at + 1} / ${n}`; head.textContent = e[3]; text.textContent = e[4]; tag.textContent = e[5]; back.disabled = !at; next.disabled = at === n - 1; pic.host.setAttribute('aria-valuenow', at + 1); pic.host.setAttribute('aria-valuetext', `${e[2]}: ${e[3]}`); pic.kick(); }
    for (const [k, v] of [['tabindex', 0], ['role', 'slider'], ['aria-label', L('Results in order of time', '按时间排列的结果')], ['aria-valuemin', 1], ['aria-valuemax', n]]) pic.host.setAttribute(k, v);
    pic.host.classList.add('isp-tap'); const pick = e => go(Math.round((pic.at(e)[0] - G.a) / G.gap)); pic.host.addEventListener('click', pick); pic.host.addEventListener('pointermove', e => { if (e.buttons && e.pointerType === 'mouse') pick(e); });
    pic.host.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); go(at + d); } });
    body.append(pic.host, el('div', { class: 'isp-card' }, el('div', {}, date, head), bar(back, next), el('div', { 'aria-live': 'polite' }, text, tag)), more(L('All twelve as a list', '十二个结果的列表'), el('div', { html: table([L('When', '时间'), L('What', '结果'), L('Speaks for', '支持')], E.map(e => [e[2], `${e[3]}. ${e[5]}`.replace(/\. (?=[一-鿿])/, '。'), e[0] > 0 ? L('a room', '有房间') : L('no room', '没有房间')])) })));
    go(3); return o => go(o.at);
  };

  // ---- 4. One thread through ten copies --------------------------------------
  // Thirty dots, numbered along the thread: 3 · copy + place. In this order the machine of the core file is exactly
  // "one dot on", with a tie from the end of each copy to the beginning of the next.
  make['isp-loom'] = body => {
    const START = 2, GOAL = 27, S = { view: 'ten', ties: Array(9).fill(true), from: START, k: 0, true: false, again: 0, busy: false }, out = speaker(), one = () => S.view === 'one', far = () => S.view === 'next', usual = () => S.from === START;
    const mode = tabs(L('Which machine', '哪台机器'), [['one', L('One copy', '一份')], ['apart', L('Ten copies', '十份')], ['ten', L('Tied', '接起来')], ['next', L('Next round', '下一轮')]], v => set({ view: v }));
    const run = button('', () => { if (S.busy) { S.busy = false; pic.stop(); tell(); } else go(); }, 'q-go'), steps = range(L('Push', '第几推'), 0, 28, String, v => { pic.stop(); S.busy = false; S.k = v; tell(); });
    // how far a load on dot p can go: to the end of its piece
    const last = p => { if (one()) return 2; let j = Math.floor(p / 3); while (j < 9 && S.ties[j]) j++; return 3 * j + 2; }, life = () => last(S.from) - S.from + 1, hits = () => usual() && !one() && last(S.from) >= GOAL, stop = () => hits() ? GOAL - START : life();
    const trips = {}, trip = () => { const cut = new Set(S.ties.map((t, j) => t ? -1 : j)), id = [...cut].join(); return trips[id] || (trips[id] = C.journey(2, 0, cut)); };
    function go() { const from = S.k >= stop() ? 0 : S.k, to = stop(); if (still.matches) { S.k = to; tell(); return; } S.busy = true; S.k = from; tell(); pic.move((to - from) * 105 + 80, t => { const k = from + Math.floor((to - from) * t + 1e-6); if (k !== S.k) { S.k = k; tell(); } }, () => { S.busy = false; tell(); }); }
    function set(o) {
      pic.stop(); const was = S.ties.join(); Object.assign(S, { k: 0, busy: false, again: 0 });
      if (o.view && o.view !== S.view) { S.view = o.view; S.from = far() ? 19 : START; if (o.view === 'apart') S.ties.fill(false); if (o.view === 'ten' || far()) S.ties.fill(true); } else if (o.view === 'ten') S.ties.fill(true);
      if (o.view !== undefined) S.true = false;
      if (o.cut !== undefined) { S.ties.fill(true); if (o.cut >= 0) S.ties[o.cut] = false; }
      if (o.flip !== undefined) { S.ties[o.flip] = !S.ties[o.flip]; S.again = S.ties[o.flip] ? o.flip + 1 : 0; if (S.view === 'apart') S.view = 'ten', S.loose = true; if (S.ties.every(t => !t)) S.view = 'apart'; }
      if (S.ties.every(Boolean)) S.loose = false; if (o.from !== undefined) S.from = o.from; else if (o.view || o.cut !== undefined) S.from = far() ? 19 : START;
      if (o.true !== undefined) S.true = o.true; if (S.true) S.from = START; tell(); if (o.play) go();
    }
    function tell() {
      const p = S.from, end = last(p), copy = j => Math.floor(j / 3) + 1, cut = S.ties.indexOf(false), size = end - p + 1; let t;
      if (far()) t = L(`Now the whole thread is one row, and there are far more copies of it. In one copy, dot ${p + 1} comes after the goal. Tied together, copy 1’s dot ${p + 1} comes before the last copy’s goal.`, `现在，整根线成了一行，而且份数多得多。在单独一份里，第 ${p + 1} 个点排在目标后面。接起来以后，第 1 份的第 ${p + 1} 个点就排在最后一份的目标前面了。`);
      else if (one()) t = S.k ? L('Gone after one push. The start was the last dot, so there was nowhere left to go.', '推一下就没了。出发点是最后一个点，后面无处可去。') : p === START ? L('One copy. Loads only move right. The start comes last and the goal comes first, so this load can never reach it.', '一份。东西只会往右走。出发点在最后，目标在最前，所以永远到不了。') : L('Loads only move right, so the shaded dots are all this load will ever visit.', '东西只会往右走，所以有底色的点就是它能到的全部。');
      else if (S.true) t = S.k >= trip().states.length ? L('Nothing is left of the load.', '什么也没剩下。') : L(`Push ${S.k}, in the machine’s own coordinates. A bigger dot holds more of the load. ${trip().first === S.k ? 'Now it touches the goal in copy 10.' : S.k ? 'It spreads over neighbouring copies.' : 'Half sits in copy 1 and half in copy 10.'}`, `第 ${S.k} 推，用机器自己的坐标来看。点越大，东西越多。${trip().first === S.k ? '现在它碰到了第 10 份里的目标。' : S.k ? '它会散到相邻的几份上。' : '一半在第 1 份，一半在第 10 份。'}`);
      else if (S.k > end - p) t = hits() ? L('One push too many: the load has run off the end.', '推过头了，东西从末尾掉了出去。') : usual() ? L(`It fell off the end of copy ${copy(end)}. The goal in copy 10 lies outside the shaded room, so the two never meet.`, `它从第 ${copy(end)} 份的末尾掉了出去。第 10 份里的目标在有底色的房间外面，两者永远碰不上。`) : L('The load has run off the end. It never left the shaded dots.', '东西从末尾掉了出去，始终没有离开有底色的点。');
      else if (hits() && S.k === GOAL - START) t = L('Push 25: the load that started in copy 1 reaches the goal in copy 10.', '第 25 推：从第 1 份出发的东西，到达了第 10 份里的目标。');
      else if (S.k) t = L(`Push ${S.k}. The load is in copy ${copy(p + S.k)}.`, `第 ${S.k} 推，东西在第 ${copy(p + S.k)} 份里。`);
      else if (S.view === 'apart') t = L('Ten copies, not tied. Each load is kept half in copy 1 and half in copy 10. In both, the start still comes after the goal.', '十份，还没接起来。每样东西都一半存在第 1 份，一半存在第 10 份。在这两份里，出发点都还排在目标后面。');
      else if (p >= 3 && !usual()) t = p % 3 === 0 && S.ties.every(Boolean) ? L(`All tied, and yet a load from here visits only these ${size} dots, never an earlier one. The shaded dots are still a room.`, `全都接着，但从这里出发的东西只会经过这 ${size} 个点，不会回到更前面。有底色的点仍然是一个房间。`) : L(`A load from here visits only the ${size} shaded dots, never an earlier one. They are a room.`, `从这里出发的东西只会经过这 ${size} 个有底色的点，不会回到更前面。它们就是一个房间。`);
      else if (!p && end === 29) t = L('From the very first dot, a load visits all thirty.', '从最前面的点出发，三十个点都会经过。');
      else if (S.again && hits()) t = L(`Tied again. Loads leak past the tie now, so the first piece is no longer a room. The second piece still is: tap the first dot of copy ${S.again + 1}.`, `又接上了。东西会漏过这个接头，所以前一段不再是房间。后一段仍然是：点一下第 ${S.again + 1} 份的第一个点看看。`);
      else if (cut >= 0) t = L(`The tie after copy ${copy(end)} is ${S.loose ? 'missing' : 'cut'}. Whatever starts above it stays above it. The shaded dots are a room, and the goal in copy 10 is outside.`, `第 ${copy(end)} 份后面${S.loose ? '没有接头' : '的接头断了'}。从它上面出发的东西，会一直留在上面。有底色的点是一个房间，第 10 份里的目标在外面。`);
      else t = L('Read the rows like lines of a page. The start in copy 1 now comes before the goal in copy 10.', '像读书一样一行一行读下去。第 1 份里的出发点，现在排在第 10 份里的目标前面了。');
      out.set(t); mode.set(S.view); run.textContent = S.busy ? L('Pause', '暂停') : S.k && S.k >= stop() ? L('Run again', '再来一次') : L('Run the load', '让它走'); run.hidden = steps.hidden = far(); steps.max(S.true ? trip().states.length - 1 : life()); steps.set(S.k); real.disabled = one() || far(); real.setAttribute('aria-pressed', S.true);
      dots.setAttribute('aria-valuenow', p + 1); dots.setAttribute('aria-valuetext', t); pic.kick();
    }
    let G = { x: [], y: [] };
    // from the end of one row, down between the rows, and back to the beginning of the next
    const tie = (a, b, y, h, r, gap) => { const m = y + h / 2; return gap ? [`M${a} ${y}h${r / 2}a${r} ${h / 4} 0 0 1 0 ${h / 2}H${gap[1]}`, `M${gap[0]} ${m}H${b - r / 2}a${r} ${h / 4} 0 0 0 0 ${h / 2}h${r / 2 - 9}`] : [`M${a} ${y}h${r / 2}a${r} ${h / 4} 0 0 1 0 ${h / 2}H${b - r / 2}a${r} ${h / 4} 0 0 0 0 ${h / 2}h${r / 2 - 9}`]; };
    const flag = (x, y, up, start) => word(start ? L('start', '出发') : L('goal', '目标'), x, y + (up ? -16 : 26), start ? 'one' : 'two');
    function ten(w) {
      const rows = one() ? 1 : 10, h = 40, a = one() ? 40 : 84, b = w - 34, X = [a, (a + b) / 2, b], top = one() ? 64 : 32, Y = j => top + j * h, end = last(S.from), head = S.from + S.k, R = 5; let s = '';
      G = { x: X, y: Y, rows, knot: (X[1] + X[2]) / 2 };
      const at = p => [X[p % 3], Y(Math.floor(p / 3))], shares = S.true && !one() ? (trip().states[S.k] || { glow: Array(30).fill(0) }).glow : null;
      if (!shares) for (let j = Math.floor(S.from / 3); j <= Math.floor(end / 3); j++) { const l = j === Math.floor(S.from / 3) ? X[S.from % 3] : a; s += block(l - 14, Y(j) - 14, b - l + 28, 28, PALE, 14); }
      for (let j = 0; j < rows; j++) {
        if (!one()) s += word(L(`copy ${j + 1}`, `第 ${j + 1} 份`), 0, Y(j) + 4, '', 'start');
        if (!shares) for (let i = 0; i < 2; i++) { const p = 3 * j + i, lit = p >= S.from && p < Math.min(head, end); s += arrow(X[i] + 13, Y(j), X[i + 1] - 13, Y(j), lit ? BLUE : GREY, lit ? 2 : 1, 5); }
        if (j < 9 && !one() && !shares) { const p = 3 * j + 2, lit = p >= S.from && p < Math.min(head, end), k = G.knot, m = Y(j) + h / 2; if (S.ties[j]) s += path(tie(b + 9, a - 9, Y(j), h, 12)[0], lit ? BLUE : GREY, lit ? 2 : 1) + dot(k, m, 4, '#fff', lit ? BLUE : GREY, 1.25); else if (S.view === 'ten' && !S.loose) s += tie(b + 9, a - 9, Y(j), h, 12, [k - 22, k + 22]).map(d => path(d, GREY)).join('') + word(L('cut', '断开'), k, m + 4); else s += dot(k, m, 4, '#fff', GREY, 1, 'stroke-dasharray="2 2"'); }
      }
      for (let p = 0; p < 3 * rows; p++) if (!shares) s += dot(...at(p), R, '#fff', GREY); else s += dot(...at(p), 1.5, GREY) + (shares[p] > 1e-4 ? dot(...at(p), 1 + 14 * Math.sqrt(shares[p]), BLUE) : '');
      const ends = one() ? [0] : [0, 9]; for (const j of ends) { const g = at(3 * j), t = at(3 * j + 2), up = !j; s += dot(...g, 9, 'none', RED, 2) + flag(...g, up, false); if (usual()) s += dot(...t, 9, 'none', BLUE, 2) + flag(...t, up, true); }
      if (!usual() && !shares) s += dot(...at(S.from), 9, 'none', BLUE, 2);
      if (!shares) { if (head <= end) s += dot(...at(head), 6.5, BLUE); if (usual() && !one() && !S.k) s += dot(...at(29), 6.5, BLUE); }
      return [one() ? 104 : top + 9 * h + 34, s];
    }
    // the next round: thirty dots to a row
    function next(w) {
      const a = w < 560 ? 74 : 84, b = w - 18, h = 46, names = [L('copy 1', '第 1 份'), L('copy 2', '第 2 份'), L('copy 3', '第 3 份'), '⋮', L('last copy', '最后一份')], X = i => a + (b - a) * i / 29, Y = j => 34 + j * h, r = clamp((b - a) / 29 * .24, 1.7, 3.5), g = 7; let s = ''; G = { x: Array.from({ length: 30 }, (_, i) => X(i)), y: Y, rows: 1 };
      names.forEach((t, j) => {
        s += word(t, 0, Y(j) + 4, '', 'start'); if (j < 4) s += path(tie(b, a + 5, Y(j), h, 10)[0], BLUE, 1.5, j > 1 ? 'stroke-dasharray="1 5"' : ''); if (j === 3) return;
        const from = j ? 0 : S.from, to = j === 4 ? g : 29; s += line(X(0), Y(j), X(29), Y(j), GREY) + line(X(from), Y(j), X(to), Y(j), BLUE, 2); for (let i = 0; i < 30; i++) s += dot(X(i), Y(j), r, i >= from && i <= to ? BLUE : '#fff', i >= from && i <= to ? BLUE : GREY, 1);
      });
      for (const j of [0, 4]) s += dot(X(g), Y(j), 7, j ? RED : '#fff', RED, 2) + flag(X(g), Y(j), !j, false) + dot(X(S.from), Y(j), 7, j ? '#fff' : BLUE, BLUE, 2) + flag(X(S.from), Y(j), !j, true); return [Y(4) + 36, s];
    }
    const pic = picture(L('Copies of a three-dot chain, one under the other. Arrows run right along each row, and ties lead from the end of each row to the beginning of the next.', '一条三点链的许多副本，一行一份，从上到下排列。每一行里箭头向右，接头从每行的末尾通向下一行的开头。'), w => { const r = far() ? next(w) : ten(w); knots.forEach((b, j) => { b.hidden = one() || far() || S.true; if (!b.hidden) { b.style.transform = `translate(${r1(G.knot)}px,${G.y(j) + 20}px)`; b.setAttribute('aria-label', S.ties[j] ? L(`Cut the tie after copy ${j + 1}`, `剪断第 ${j + 1} 份后面的接头`) : L(`Tie copy ${j + 1} to copy ${j + 2}`, `把第 ${j + 1} 份接到第 ${j + 2} 份`)); } }); return r; });
    const dots = el('div', { class: 'isp-dots', tabindex: 0, role: 'slider', 'aria-label': L('Dot the load starts from', '东西从哪个点出发'), 'aria-valuemin': 1, 'aria-valuemax': 30 }), limit = () => one() ? 2 : 29;
    dots.addEventListener('click', e => { if (S.true) return; const [x, y] = pic.at(e), i = G.x.reduce((m, v, k) => Math.abs(v - x) < Math.abs(G.x[m] - x) ? k : m, 0), j = clamp(Math.round((y - G.y(0)) / 40), 0, G.rows - 1); if (far() || Math.abs(G.x[i] - x) < 44) set({ from: far() ? clamp(i, 8, 29) : 3 * j + i }); });
    dots.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowUp: far() || one() ? -1 : -3, ArrowRight: 1, ArrowDown: far() || one() ? 1 : 3 }[e.key]; if (!d || S.true) return; e.preventDefault(); set({ from: clamp(S.from + d, far() ? 8 : 0, limit()) }); });
    const knots = Array.from({ length: 9 }, (_, j) => el('button', { type: 'button', class: 'isp-knot', click: () => set({ flip: j }) })), real = button(L('Show the load in real coordinates', '用真实坐标显示'), () => set({ true: !S.true }));
    pic.host.append(dots, ...knots);
    body.append(mode, el('div', { class: 'isp-two' }, pic.host, el('div', { class: 'isp-side' }, out.say, out.heard, bar(run, steps))), more(L('What the picture leaves out', '这幅图省略了什么'),
      L('This is a real machine of the paper’s kind, with 30 directions. The dots are directions chosen so that a push is exactly “one dot on”: full strength inside a row, 1/34 of that across a tie. Those directions are tilted against each other. In the machine’s own upright coordinates a load is smeared over up to three neighbouring copies, and it shrinks fast, so the picture scales it back to full size after every push. It still first touches the goal at push 25.', '这是论文里那类机器的一个真实例子，有 30 个方向。每个点代表一个方向，这些方向经过挑选，让“推一下”正好是“前进一个点”：在一行之内是满力，跨过接头时只有 1/34。它们彼此是倾斜的。换成机器自己的直角坐标，东西会散在最多三份相邻的副本上，而且衰减得很快，所以图里每推一次都放大回原来的大小。它第一次碰到目标，仍然是在第 25 推。'), bar(real)));
    set({}); return o => set(o);
  };

  // ---- 5. One recipe, two results --------------------------------------------
  make['isp-switch'] = body => {
    const SIZES = [4, 9, 16, 25, 36, 64, 144, 256, 576, 1024], S = { l: 1, r: -0.6, i: 2, proof: false, err: 0 }, D = { l: 1, r: -0.6 }, out = speaker(), P = C.proofSize();
    const many = range(L('Copies', '份数'), 0, SIZES.length - 1, v => big(2 * SIZES[v] + 2), v => { S.i = v; S.proof = false; work(); }), ask = button(L('As many as the proof wants', '证明要多少份'), () => { S.proof = !S.proof; work(); });
    let job = 0, noise = [];
    function work(slow) {
      const m = SIZES[S.i], id = ++job, a = { ...D }; noise = C.leftover(S.l, S.r, m); many.set(S.i); if (S.proof) many.querySelector('b').textContent = big(P.copies); ask.setAttribute('aria-pressed', S.proof); pic.move(slow ? 350 : 0, t => { D.l = mix(a.l, S.l, ease(t)); D.r = mix(a.r, S.r, ease(t)); }); if (S.proof) { tell(); return; }
      const g = C.error(S.l, S.r, m, m > 300 ? 90 : 200); (function slice() { if (id !== job) return; const t = performance.now(); let s; do { s = g.next(); } while (!s.done && performance.now() - t < 9); if (s.done) { S.err = s.value; tell(); } else setTimeout(slice, 0); })();
    }
    function tell() {
      const e = S.err; out.set(S.proof ? L(`At its second step the proof wants ${big(P.copies)} copies, a machine with ${big(P.rows)} rows. The leftover is then sure to be at most 1/128.`, `到第二步，证明要用 ${big(P.copies)} 份，也就是一台 ${big(P.rows)} 行的机器。这时能保证杂音不超过 1/128。`)
        : L(`The first copy goes to ${num(S.l)}, the last to ${num(S.r)}, and the ${big(2 * SIZES[S.i])} helpers should stay at zero. In all, the leftover is ${num(e)} of a full pull.${e > 0.5 ? ' Add copies to quiet it.' : ''}`, `第一份到 ${num(S.l)}，最后一份到 ${num(S.r)}，中间 ${big(2 * SIZES[S.i])} 份帮手本该停在零。加在一起，杂音是满力的 ${num(e)}。${e > 0.5 ? '份数再多些，就会安静下来。' : ''}`));
      left.now(S.l, num(S.l)); right.now(S.r, num(S.r));
    }
    let G = {};
    const pic = picture(L('A parabola through three points, at the labels −1, 0 and +1. Beside it, what each copy does: the first and last follow the two outer points, the helpers between stay near zero.', '一条抛物线经过标签 −1、0、+1 处的三个点。旁边是每一份的动作：第一份和最后一份跟着外侧两个点走，中间的帮手停在零附近。'), w => {
      const small = w < 640, h = small ? 410 : 300, A = small ? { l: 26, r: w - 26, y: 112, u: 74 } : { l: 26, r: w * .4, y: 160, u: 104 }, B = small ? { l: 10, r: w - 10, y: 316, u: 40 } : { l: w * .52, r: w - 10, y: 160, u: 64 }, c = (A.l + A.r) / 2, bw = (A.r - A.l) / 2 - 12, X = s => c + s * bw, Y = v => A.y - v * A.u, m = SIZES[S.i], n = 2 * m + 2; let s = ''; G = A;
      s += word(small ? L('The recipe’s height at each label', '配方在每个标签处的高度') : L('Height of the recipe at each label', '配方在每个标签处的高度'), A.l - 26, 14, '', 'start') + line(A.l - 14, A.y, A.r + 14, A.y); let d = ''; for (let i = 0; i <= 48; i++) { const q = -1.1 + 2.2 * i / 48; d += (i ? 'L' : 'M') + r1(X(q)) + ' ' + r1(Y(C.parabola(D.l, D.r, q))); }
      s += line(X(-1), A.y, X(-1), Y(D.l), BLUE) + line(X(1), A.y, X(1), Y(D.r), RED) + path(d, INK, 1.75) + dot(c, A.y, 4, '#fff', INK) + dot(X(-1), Y(D.l), 8, BLUE) + dot(X(1), Y(D.r), 8, RED); left.put(X(-1), Y(D.l)); right.put(X(1), Y(D.r));
      const under = (v, y) => y + (v < 0 ? -10 : 18), side = D.l > D.r ? 1 : -1; s += word('−1', X(-1), under(D.l, A.y), 'k') + word('+1', X(1), under(D.r, A.y), 'k') + word('0', c - 12 * side, A.y + 18, 'k', side > 0 ? 'end' : 'start');
      // what each copy does: a bar for the ends, and a grey span as tall as what is left over
      const x = j => B.l + (B.r - B.l) * j / (n - 1), px = (B.r - B.l) / (n - 1), y = v => B.y - v * B.u, wide = clamp(px * .5, 1.5, 7), loud = j => S.proof ? 0.004 : noise[j] || 0; s += word(L('What each copy does', '每一份做了什么'), B.l - 10, small ? 220 : 14, '', 'start') + line(B.l - 10, B.y, B.r + 10, B.y);
      const span = (j, v) => line(x(j), y(v - loud(j)), x(j), y(v + loud(j)), '#cbc8c3', wide);
      if (px > 4) for (let j = 1; j < n - 1; j++) s += span(j, 0); else s += block(x(1), y(loud(2)), x(n - 2) - x(1), Math.max(1, 2 * loud(2) * B.u), '#cbc8c3');
      for (const [j, v, ink] of [[0, D.l, BLUE], [n - 1, D.r, RED]]) s += line(x(j), y(v - loud(j)), x(j), y(v + loud(j)), '#cbc8c3', 7) + line(x(j), B.y, x(j), y(v), ink, 2) + dot(x(j), y(v), 4.5, ink);
      const f = small ? h - 4 : h - 6; s += word(L('first', '第一份'), B.l - 8, f, 'one', 'start') + word(L('last', '最后一份'), B.r + 8, f, 'two', 'end') + word(S.proof ? L(`${big(2 * P.helpers)} helpers`, `${big(2 * P.helpers)} 份帮手`) : L(`${big(2 * m)} helpers`, `${big(2 * m)} 份帮手`), (B.l + B.r) / 2, f);
      return [h, s];
    });
    const pull = (k, name) => handle(pic, name, [-1, 1], (_, y) => { S[k] = clamp(Math.round((G.y - y) / G.u * 20) / 20, -1, 1); D[k] = S[k]; S.proof = false; work(); }, d => { S[k] = clamp(Math.round(S[k] * 20 + d) / 20, -1, 1); S.proof = false; work(); }), left = pull('l', L('Height for the first copy', '第一份的高度')), right = pull('r', L('Height for the last copy', '最后一份的高度'));
    const rows = [[4, 1.895, 1.281], [16, 0.595, 0.64], [64, 0.261, 0.32], [256, 0.126, 0.16], [1024, 0.063, 0.08]].map(([m, a, b]) => [big(2 * m + 2), big(6 * m + 6), num(1 / Math.sqrt(m), 3), num(a), num(b)]);
    body.append(pic.host, out.say, out.heard, bar(many, ask), more(L('The helpers’ labels, and what copies buy', '帮手的标签，以及份数换来了什么'),
      L('The helpers can’t all have the label 0. For the thread to end neatly after the last copy, the squares of all the labels must add up to 0. The two ends already give (−1)² + 1² = 2, so the helpers’ squares must add up to −2. No ordinary numbers do that. The helpers get imaginary labels, half of them +i/√m and half −i/√m, where 2m is the number of helpers. The more helpers there are, the closer each one sits to 0, and the less it shakes.', '帮手的标签不能全是 0。要让线在最后一份之后干净地结束，所有标签的平方加起来必须是 0。两端已经贡献了 (−1)² + 1² = 2，所以帮手的平方和必须是 −2。普通的数做不到。于是帮手的标签取虚数，一半是 +i/√m，一半是 −i/√m，其中 2m 是帮手的份数。帮手越多，每一份离 0 越近，抖得也越轻。'),
      el('div', { html: table([L('Copies', '份数'), L('Rows', '行数'), L('Size of a helper’s label', '帮手标签的大小'), L('Leftover, both ends at 1', '杂音，两端都为 1'), L('Leftover, ends at 1 and −1', '杂音，两端为 1 和 −1')], rows) })));
    work(); return o => { S.proof = !!o.proof; if (o.l !== undefined) S.l = o.l; if (o.r !== undefined) S.r = o.r; if (o.m) S.i = Math.max(0, SIZES.indexOf(o.m)); work(true); };
  };

  // ---- 6. Left, right, or a coin ----------------------------------------------
  make['isp-coins'] = body => {
    const DEEP = 6, N = 64, S = { noise: new Float64Array(N), seen: new Float64Array(N), pick: 0, path: null, t: 0, by: '', set: '', good: 0, all: 0 }, out = speaker();
    const attack = { drop: i => i ? 0 : C.INK, best: i => i < N / 4 ? C.INK / Math.sqrt(N / 4) : 0, even: () => C.INK / Math.sqrt(N), clear: () => 0 };
    const kinds = tabs(L('Where the noise goes', '噪声放在哪里'), [['drop', L('One corner', '全放一处')], ['best', L('Worst case', '最坏情形')], ['even', L('Spread', '平摊')], ['clear', L('No noise', '没有噪声')]], id => pour(id));
    const pour = id => { const from = S.seen; S.noise = S.noise.map((_, i) => attack[id](i)); Object.assign(S, { path: null, set: id, good: 0, all: 0 }); tell(); pic.move(350, t => { S.seen = S.noise.map((v, i) => mix(from[i], v, ease(t))); }); };
    const read = by => { S.by = by; S.path = Array.from({ length: DEEP }, () => by === 'coin' && Math.random() < .5 ? 1 : 0); S.t = 0; S.seen = S.noise; pic.move(900, t => { S.t = t * DEEP; }, () => { if (by === 'coin') { S.all++; if (C.readings(S.noise)[leaf()] < C.LIMIT - 1e-9) S.good++; } tell(); }); };
    const leaf = () => S.path.reduce((a, b) => 2 * a + b, 0), toss = button(L('Read by tossing coins', '抛硬币来读'), () => read('coin'), 'q-go'), always = button(L('Always read left', '总读左边'), () => read('left'));
    function tell() {
      const R = C.readings(S.noise), bad = C.spoiled(S.noise), left = Math.round(100 * clamp(1 - (C.used(S.noise) / C.INK) ** 2)); let t;
      if (S.path && S.t >= DEEP) { const e = R[leaf()], ok = e < C.LIMIT - 1e-9; t = S.by === 'left' ? L(`Always left ends at corner 1, off by ${num(e)}. ${ok ? 'Fine this time. Now put all the noise there.' : 'The message itself has size 1, so this reading is ruined.'}`, `总读左边会到第 1 个角落，偏差 ${num(e)}。${ok ? '这次没事。现在把噪声全放到那里试试。' : '信息本身的大小是 1，所以这次读数毁了。'}`) : L(`The coins led to corner ${leaf() + 1}, off by ${num(e)}: ${ok ? 'a good reading' : 'ruined'}. So far ${S.good} of ${S.all} good.`, `硬币带到第 ${leaf() + 1} 个角落，偏差 ${num(e)}：${ok ? '读数没问题' : '毁了'}。到现在 ${S.all} 次里有 ${S.good} 次没问题。`); }
      else t = left === 100 ? L('No noise, so all 64 readings come out right. Drag under the corners to add some. Can you ruin more than 16?', '没有噪声，64 个读数全对。在角落下方拖动可以加噪声。你能毁掉超过 16 个吗？') : bad >= N / 4 ? L(`${bad} of 64 corners ruined. That is the most this much noise can do: one quarter. Three readings in four still come out right.`, `64 个角落毁了 ${bad} 个。这么多噪声最多只能做到四分之一。四次读数里仍有三次是对的。`) : L(`${bad} of 64 corners ruined, ${left}% of the noise unused. Drag under the corners to add some. Can you ruin more than 16?`, `64 个角落毁了 ${bad} 个，噪声还剩 ${left}% 没用。在角落下方拖动可以加噪声。你能毁掉超过 16 个吗？`);
      out.set(t); kinds.set(S.set); area.setAttribute('aria-valuenow', S.pick + 1); area.setAttribute('aria-valuetext', L(`corner ${S.pick + 1}, off by ${num(R[S.pick])}, ${bad} ruined in all`, `第 ${S.pick + 1} 个角落，偏差 ${num(R[S.pick])}，一共毁了 ${bad} 个`)); pic.kick();
    }
    let G = {};
    const pic = picture(L('A tree that splits left and right six times, ending in 64 corners. Under each corner a bar shows how far off a reading there would be.', '一棵左右分叉六次的树，末端是 64 个角落。每个角落下面的竖条表示在那里读会偏多少。'), w => {
      const l = 6, h = w < 560 ? 340 : 380, top = 26, mid = h * .54, X = i => l + (w - 2 * l) * (i + .5) / N, high = h - mid - 40, y0 = mid + 7, gap = (w - 2 * l) / N, node = (d, i) => [l + (w - 2 * l) * (i + .5) / (1 << d), mix(top, mid, Math.pow(d / DEEP, .9))]; G = { l, w, mid: y0, high }; area.style.top = mid - 6 + 'px'; let d = '', s = '';
      for (let k = 0; k < DEEP; k++) for (let i = 0; i < 1 << k; i++) for (const b of [0, 1]) d += `M${node(k, i).map(r1).join(' ')}L${node(k + 1, 2 * i + b).map(r1).join(' ')}`; s += path(d, '#cbc8c3') + word(L('reading starts here', '从这里开始读'), w / 2, 12);
      const limit = y0 + C.LIMIT * high, wide = Math.max(3, Math.min(9, gap * .62)), f = Math.sqrt(N); s += line(0, limit, w, limit, INK, 1, 'stroke-dasharray="4 4"');
      for (let i = 0; i < N; i++) { const e = f * S.seen[i], bad = e >= C.LIMIT - 1e-9, x = X(i), b = y0 + Math.min(1, e) * high; if (e > .004) s += block(x - wide / 2, y0, wide, b - y0, bad ? RED : '#cbc8c3'); s += dot(x, mid, Math.min(3, gap * .32), bad ? RED : GREY); if (bad) { const z = Math.min(3, gap * .36), m = b + 8; s += path(`M${r1(x - z)} ${r1(m - z)}l${r1(2 * z)} ${r1(2 * z)}m0 ${r1(-2 * z)}l${r1(-2 * z)} ${r1(2 * z)}`, RED, 1.25); } }
      s += word(L('past the dashed line, a reading is ruined', '越过虚线，读数就算毁了'), w, h - 3, '', 'end');
      if (S.path) { let i = 0, p = node(0, 0), t = `M${p.map(r1).join(' ')}`; for (let k = 0; k < Math.min(DEEP, S.t); k++) { i = 2 * i + S.path[k]; const q = node(k + 1, i), c = clamp(S.t - k); p = [mix(p[0], q[0], c), mix(p[1], q[1], c)]; t += `L${p.map(r1).join(' ')}`; } s += path(t, BLUE, 2.5) + dot(...p, 5, BLUE); }
      if (document.activeElement === area && area.matches(':focus-visible')) s += dot(X(S.pick), mid, 8, 'none', INK, 1.5); return [h, s + dot(w / 2, top, 4, INK)];
    });
    // Noise put on one corner comes out of the others once the supply is used up
    const put = (i, e) => { const r = clamp(e / Math.sqrt(N), 0, C.INK), rest = Math.sqrt(S.noise.reduce((s, v, j) => s + (j === i ? 0 : v * v), 0)), room = Math.sqrt(Math.max(0, C.INK ** 2 - r * r)), k = rest > room ? room / rest : 1; S.noise = S.noise.map((v, j) => j === i ? r : v * k); S.seen = S.noise; S.pick = i; Object.assign(S, { path: null, set: '', good: 0, all: 0 }); };
    const area = el('div', { class: 'isp-dots', tabindex: 0, role: 'slider', 'aria-label': L('Noise at the corners. Left and right choose a corner, up and down change its noise.', '各角落上的噪声。左右键选角落，上下键改噪声大小。'), 'aria-valuemin': 1, 'aria-valuemax': 64 }); pic.host.append(area);
    // A mouse paints at once. A finger paints when it taps or moves sideways, so that swiping up and down still scrolls.
    let was = null, down = null; const paint = e => { const [x, y] = pic.at(e), i = clamp(Math.floor((x - G.l) / (G.w - 2 * G.l) * N), 0, N - 1), v = clamp((y - G.mid) / G.high); pic.stop(); for (let j = was ? was.i : i, s = Math.sign(i - j) || 1; ; j += s) { put(j, was && was.i !== i ? mix(was.v, v, (j - was.i) / (i - was.i)) : v); if (j === i) break; } was = { i, v }; tell(); };
    area.addEventListener('pointerdown', e => { if (e.button) return; was = null; down = { x: e.clientX, y: e.clientY, on: e.pointerType === 'mouse' }; area.setPointerCapture(e.pointerId); if (down.on) paint(e); });
    area.addEventListener('pointermove', e => { if (!down) return; if (!down.on && Math.abs(e.clientX - down.x) > 6 && Math.abs(e.clientX - down.x) > Math.abs(e.clientY - down.y)) down.on = true; if (down.on) paint(e); });
    area.addEventListener('pointerup', e => { if (down && !down.on && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) paint(e); down = null; }); area.addEventListener('pointercancel', () => { down = null; }); for (const n of ['focus', 'blur']) area.addEventListener(n, () => pic.kick());
    area.addEventListener('keydown', e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, .05], ArrowUp: [0, -.05] }[e.key]; if (!m) return; e.preventDefault(); pic.stop(); S.pick = clamp(S.pick + m[0], 0, N - 1); if (m[1]) put(S.pick, C.readings(S.noise)[S.pick] + m[1]); tell(); });
    body.append(pic.host, out.say, out.heard, bar(toss, always), bar(kinds), more(L('Why never more than a quarter', '为什么不会超过四分之一'),
      L('Each reading is magnified by √2 at every level, so by 8 after six. Square the 64 errors and take the average: the 64 magnifications and the 64 corners cancel, and what is left is the total noise squared, at most 1/64. If more than a quarter of the corners were off by 1/4 or more, the average of the squares would be over ¼ × 1/16 = 1/64. So that can’t happen.', '每下一层，读数放大 √2 倍，六层就是 8 倍。把 64 个偏差平方再取平均：放大的 64 倍和 64 个角落正好抵消，剩下的就是噪声总量的平方，至多 1/64。如果超过四分之一的角落偏差达到 1/4，平方的平均就会超过 ¼ × 1/16 = 1/64。所以这不可能。'),
      L('You could divide by √2 at every level instead and always read left. That tames the noise, but the message shrinks with it: after six levels only 1/8 of it is left, and it keeps fading as the levels go on.', '也可以每层都除以 √2，然后总读左边。噪声是压住了，可信息也跟着变小：六层以后只剩 1/8，层数越多越弱。')));
    S.noise = S.noise.map((_, i) => 0.035 * Math.exp(-(((i - 41) / 3) ** 2)) + 0.055 * Math.exp(-(((i - 14) / 1.8) ** 2))); S.seen = S.noise; tell();
    return o => { if (o.ink) { pour(o.ink); pic.stop(); S.seen = S.noise; } if (o.read) read(o.read); };
  };

  // ---- Building, and the links in the text ------------------------------------
  const built = {}, waiting = {};
  function build(id) {
    const fig = document.getElementById(id); if (!fig || built[id]) return;
    try { built[id] = make[id](fig.querySelector('.isp-body')); fig.classList.add('ready'); if (waiting[id]) { built[id](waiting[id]); delete waiting[id]; } } catch (error) { window.figureFailed(fig); throw error; }
  }
  for (const id in make) { const fig = document.getElementById(id); if (fig) window.whenNear(fig, () => build(id)); }
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a.act[data-go]'); if (!a) return; const id = a.getAttribute('href').slice(1), fig = document.getElementById(id); if (!make[id] || !fig) return;
    e.preventDefault(); const o = JSON.parse(a.dataset.go); if (built[id]) built[id](o); else { waiting[id] = o; build(id); }
    const b = fig.querySelector('.isp-body').getBoundingClientRect(); fig.scrollIntoView({ block: b.height > innerHeight * 0.85 ? 'start' : 'center', behavior: still.matches ? 'auto' : 'smooth' });
  });
})();
