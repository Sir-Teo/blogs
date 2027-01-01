/* The seven figures of "The most a crossroads in an empty field can save", and the wiring that lets links in the text
   drive them. The mathematics is in proof-steiner-core.js, the canvas and controls in proof-steiner-stage.js. */
(function () {
  'use strict';
  const C = window.SteinerCore, G = window.SteinerStage; if (!C || !G || !document.getElementById('st-phone')) return;
  const { zh, L, still, INK, SOFT, FAINT, GREY, LINE, HAIR, WASH, ONE, ONEWASH, TWO, clamp, mix, ease, el, pen, middle, glide } = G;
  const here = document.currentScript && document.currentScript.src || '', near = file => new URL(file + (here.match(/\?.*/) || [''])[0], here || document.baseURI).href;
  const commas = n => Math.round(n).toLocaleString('en-US'), pct = (v, d = 1) => (v * 100).toFixed(d) + '%', COUNT = { three: 3, four: 4, five: 5, six: 6 }, small = () => innerWidth < 620;

  // A window on the plane: fits width x height of map units into the canvas, y up.
  const view = (w = 1.6, h = 1) => { const v = { s: 1, x: 0, y: 0, fit(W, H, pad = 24, left = 0) { v.s = Math.min((W - 2 * pad) / w, (H - 2 * pad) / h); v.x = left + (W - v.s * w) / 2; v.y = (H + v.s * h) / 2; }, px: p => [v.x + p[0] * v.s, v.y - p[1] * v.s], at: q => [(q[0] - v.x) / v.s, (v.y - q[1]) / v.s] }; return v; };
  // Keep town i of P a little away from the others.
  const apart = (P, i, p, d) => { P.forEach((o, j) => { if (j !== i && C.dist(o, p) < d) p = C.add(o, C.mul(C.sub(p, o), d / (C.dist(p, o) || 1))); }); return p; };
  const both = (E, a, b) => E.some(e => e.includes(a) && e.includes(b));
  // Where two lines join the same two marks, the second moves a little to the side.
  const beside = (A, B, d) => { const l = C.dist(A, B) || 1, o = [(B[1] - A[1]) / l * d, -(B[0] - A[0]) / l * d]; return [C.add(A, o), C.add(B, o)]; };

  // ---- 1. An office that isn't there --------------------------------------------------------------------------------
  function phone(fig) {
    const shapes = C.offices, MILE = shapes.MILE, U = G.build(fig), v = view(), move = glide(), CITY = [L('Atlanta', '亚特兰大'), L('New York', '纽约'), L('Chicago', '芝加哥')];
    let P = shapes.equal.map(p => p.slice()), E = [1.02, .53], sum, hands = [], pays = [], found = false; move.set([...P.flat(), ...E]);
    const m = l => `${commas(l * MILE)} ${L('miles', '英里')}`, corner = c => C.angle(P[(c + 1) % 3], P[c], P[(c + 2) % 3]), names = () => shape.at === 'cities' ? CITY : ['A', 'B', 'C'];
    const work = () => {
      const plain = C.mst(P), best = C.fermat(...P), all = C.mst([...P, E]), arms = all.edges.filter(e => e.includes(3)).length, s = 1 - all.length / plain.length, gain = 1 - best.length / plain.length, extra = m(-s * plain.length); sum = { plain, best, all, arms, s };
      // The empty office pays for itself wherever its three roads together are shorter than the plain links. That is a
      // region without dents around the best spot, so its edge can be found along rays.
      pays = []; if (best.corner < 0) for (let k = 0; k < 90; k++) { const d = [Math.cos(k * Math.PI / 45), Math.sin(k * Math.PI / 45)]; let a = 0, b = 3; for (let i = 0; i < 22; i++) { const t = (a + b) / 2, X = C.add(best.point, C.mul(d, t)); if (P.reduce((n, p) => n + C.dist(p, X), 0) < plain.length) a = t; else b = t; } pays.push(C.add(best.point, C.mul(d, a))); }
      U.num(s < -.0005 ? '+' + pct(-s) : pct(Math.max(0, s)), s < -.0005 ? L('added to the bill', '账单多了') : L('off the bill', '账单少了'));
      // How good the spot is stays a hunt, warmer or colder, until the reader has found the best one.
      if (gain - s < .0006) found = true;
      const bill = L(`${commas(plain.length * MILE)} miles of line become ${commas(all.length * MILE)}. `, `${commas(plain.length * MILE)} 英里的线路变成 ${commas(all.length * MILE)} 英里。`); let text;
      if (best.corner >= 0) { const c = best.corner, a = Math.floor(corner(c) + 1e-6); text = L(`No spot helps. The corner at ${names()[c]} is ${a}°, and 120° is the limit.${s < -.0005 ? ` This office adds ${extra}.` : ''}`, `放在哪里都没用。${names()[c]} 处的角有 ${a}°，而 120° 就是极限。${s < -.0005 ? `这间办公室反而多花 ${extra}。` : ''}`); }
      else if (gain < .004) text = L(`Hardly worth it. One corner is close to 120°, and even the best spot would save only ${pct(gain, 2)}.`, `几乎不值得。有一个角快到 120° 了，就算放在最好的位置也只能省 ${pct(gain, 2)}。`);
      else if (s < -.0005) text = L(`Bad spot. An office here adds ${extra}. Drag it into the shaded area.`, `位置不好，多花了 ${extra}。把它拖进浅蓝色的那片地方。`);
      else if (arms < 3 || s < .0005) text = L('No gain here. The empty office only pays once it is joined to all three.', '这里没有好处。空办公室要同时连上三家才划算。');
      else if (gain - s < .0006) text = bill + (s > .1339 ? L('Three roads at 120°: no three offices can save more.', '三条路两两成 120°，三间办公室最多也只能省这么多。') : L('Three roads at 120° is the best spot.', '三条路两两成 120°，这就是最好的位置。'));
      else text = bill + (found ? L(`The best spot would take ${pct(gain)} off.`, `放在最好的位置能省 ${pct(gain)}。`) : L(`That is ${Math.min(99, Math.round(s / gain * 100))}% of the most it can save. Keep dragging.`, `已经省到了上限的 ${Math.min(99, Math.round(s / gain * 100))}%，再拖拖看。`));
      U.say(text);
      lengths.innerHTML = G.table(null, [[0, 1], [1, 2], [2, 0]].map(([a, b]) => [L(`${names()[a]} to ${names()[b]}`, `${names()[a]}到${names()[b]}`), m(C.dist(P[a], P[b])), L(`corner at ${names()[a]}: `, `${names()[a]} 处的角：`) + corner(a).toFixed(0) + '°']).concat([[L('Shortest links between the three', '三间之间最短的连法'), m(plain.length), ''], [L('With the empty office where it is', '空办公室在现在的位置'), m(all.length), (s < 0 ? '+' : '−') + pct(Math.abs(s))], [L('With it in the best spot', '空办公室在最好的位置'), m(best.length), '−' + pct(gain)]]));
      hands.forEach((h, i) => h.label(i < 3 ? L(`Office ${names()[i]}. Move it with the arrow keys`, `办公室 ${names()[i]}，用方向键移动`) : L(`Empty office, saving ${pct(s)}. Move it with the arrow keys`, `空办公室，省 ${pct(s)}，用方向键移动`)));
    };
    const tab = G.tabs(U.top, L('Where the offices are', '办公室的位置'), [['equal', L('Equal sides', '三边相等')], ['cities', L('Three cities', '三座城市')], ['wide', L('A wide corner', '有一个大角')]], k => go({ shape: k })), shape = { at: 'equal', set(k) { shape.at = k; tab.set(k); } }; shape.set('equal');
    const lengths = U.more(L('The lengths', '各段长度'));
    const S = G.stage(U.area, {
      label: L('Three offices joined by grey lines, and an empty office you can drag', '三间办公室由灰线相连，还有一间可以拖动的空办公室'), height: w => small() ? w * .76 : 400, room: 330, resize: (w, h) => v.fit(w, h, 28),
      tick(dt, now) { if (!move.step(now)) return false; const n = move.value; P = [[n[0], n[1]], [n[2], n[3]], [n[4], n[5]]]; E = [n[6], n[7]]; work(); return true; },
      lines: () => { const q = [...P, E].map(v.px), use = sum.s > .0005; return [...(use ? [] : sum.plain.edges), ...sum.all.edges.filter(e => use || e.includes(3))].map(([a, b]) => ({ a: q[a], b: q[b], color: b === 3 ? ONE : INK, text: m(C.dist([...P, E][a], [...P, E][b])) })); },
      draw(x) {
        const q = P.map(v.px), e = v.px(E), mid = middle(q), use = sum.s > .0005, c = sum.best.corner; if (pays.length) pen.shape(x, pays.map(v.px), ONEWASH);
        sum.plain.edges.forEach(([a, b]) => pen.line(x, q[a], q[b])); if (use) q.forEach(p => pen.line(x, p, e, { color: ONE, w: 2 })); else sum.all.edges.filter(d => d.includes(3)).forEach(([a]) => pen.line(x, q[a], e, { color: ONE, dash: [4, 4] }));
        const held = hands[3] && hands[3].hot, best120 = sum.plain.length && use && 1 - sum.best.length / sum.plain.length - sum.s < .0006; if (use && (held || best120)) angles(x, e, q); if (c >= 0) wide(x, q, c);
        q.forEach((p, i) => pen.town(x, p, { name: names()[i], from: mid, hot: hands[i] && hands[i].hot })); pen.dot(x, e, 7, '#fff', ONE, 2); if (hands[3] && hands[3].hot) pen.dot(x, e, 13, null, ONE, 1);
        // The empty office is named in the widest gap between its roads, until it is held and shows its angles.
        if (!best120 && !held) { const a = use ? q.map(p => Math.atan2(p[1] - e[1], p[0] - e[0])).sort((p, r) => p - r) : null, gap = a && [0, 1, 2].map(i => [(i < 2 ? a[i + 1] : a[0] + 2 * Math.PI) - a[i], a[i]]).sort((p, r) => r[0] - p[0])[0], t = gap && gap[1] + gap[0] / 2; pen.name(x, e, L('empty office', '空办公室'), a ? [e[0] - Math.cos(t), e[1] - Math.sin(t)] : c >= 0 ? [e[0], e[1] - 1] : mid, 14); }
      }
    });
    // The three angles at the empty office, written between the roads.
    function angles(x, e, q) { if (q.some(p => C.dist(p, e) < 54)) return; const a = q.map(p => Math.atan2(p[1] - e[1], p[0] - e[0])).sort((p, r) => p - r); a.forEach((s, i) => { const t = i < 2 ? a[i + 1] : a[0] + 2 * Math.PI, d = Math.round((t - s) * 180 / Math.PI), n = (s + t) / 2; if (d > 40) pen.text(x, d + '°', [e[0] + Math.cos(n) * 27, e[1] + Math.sin(n) * 22], { color: d === 120 ? ONE : FAINT, edge: false }); }); }
    // The corner that is too wide for an empty office to help.
    function wide(x, q, c) { const a = [1, 2].map(k => q[(c + k) % 3]).map(p => Math.atan2(p[1] - q[c][1], p[0] - q[c][0])); let turn = a[1] - a[0]; if (turn > Math.PI) turn -= 2 * Math.PI; if (turn < -Math.PI) turn += 2 * Math.PI; const n = a[0] + turn / 2; x.strokeStyle = SOFT; x.lineWidth = 1; x.beginPath(); x.arc(...q[c], 22, a[0], a[0] + turn, turn < 0); x.stroke(); pen.text(x, Math.floor(corner(c) + 1e-6) + '°', [q[c][0] + Math.cos(n) * 40, q[c][1] + Math.sin(n) * 34], { color: INK, size: 13 }); }
    hands = [0, 1, 2].map(i => S.handle({ label: '', get: () => v.px(P[i]), set: p => { P[i] = apart(P, i, v.at(p), .12); move.set([...P.flat(), ...E]); shape.set(''); work(); } }));
    hands.push(S.handle({ label: '', size: 52, get: () => v.px(E), set: (p, finger) => { E = v.at(p); const b = C.fermat(...P); if (finger && b.corner < 0 && C.dist(v.px(b.point), p) < 9) E = b.point; move.set([...P.flat(), ...E]); work(); } }));
    // When no spot helps, the empty office waits beside the wide corner instead of on top of it.
    const best = () => { const f = C.fermat(...P); if (f.corner < 0) return f.point; const c = P[f.corner], n = C.mul(C.add(P[(f.corner + 1) % 3], P[(f.corner + 2) % 3]), .5); return C.add(c, C.rot(C.mul(C.sub(n, c), .24 / (C.dist(n, c) || 1)), .75)); };
    const go = s => { S.quiet(); if (s.shape) { found = false; P = shapes[s.shape].map(p => p.slice()); shape.set(s.shape); } const f = C.fermat(...P); move.to([...P.flat(), ...(s.at === 'best' || f.corner >= 0 ? best() : C.add(f.point, [.22, .1]))]); if (!move.busy) { E = move.value.slice(6); work(); } S.redraw(); };
    G.button(U.bar, L('Find the best spot', '找最好的位置'), () => go({ at: 'best' }), 'q-go'); work(); return go;
  }

  // ---- 2. The soap film ------------------------------------------------------------------------------------------------
  // Four pegs at the corners of a w x h rectangle, seen from above. A film can hang in two shapes, each with one bridge
  // and four arms. It keeps its shape while the pegs move, until its bridge has shrunk to nothing; then it falls into the other.
  function soap(fig) {
    const U = G.build(fig), R3 = C.R3, A = 1.5; let ratio = 1, side = true, bridge, speed = 0, aim = null, trail = [], snapped = 0, scale = 100;
    const size = r => [A / Math.sqrt(r), A * Math.sqrt(r)], full = (r, s) => { const [w, h] = size(r); return s ? w - h / R3 : h - w / R3; }, long = (r, s) => { const [w, h] = size(r); return s ? w + R3 * h : h + R3 * w; }, excess = (r, s) => long(r, s) / Math.min(long(r, true), long(r, false)) - 1; bridge = full(ratio, side);
    const film = (s, length) => { const [w, h] = size(ratio), b = Math.max(0, length) / 2, J = s ? [[-b, 0], [b, 0]] : [[0, -b], [0, b]], P = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; return { P, J, lines: s ? [[J[0], J[1]], [P[0], J[0]], [P[3], J[0]], [P[1], J[1]], [P[2], J[1]]] : [[J[0], J[1]], [P[0], J[0]], [P[1], J[0]], [P[2], J[1]], [P[3], J[1]]] }; };
    const tell = () => { const e = excess(ratio, side); U.say(snapped ? L('Snap. The film held on until it was <b>15.5%</b> too long, then fell into the short shape.', '啪。肥皂膜一直撑到比最短的长 <b>15.5%</b>，才落进短的那个形状。') : e < .0005 ? L('For these four pegs the film is the shortest network. Now drag a peg.', '对这四根柱子来说，肥皂膜就是最短的网络。现在拖动一根柱子。') : L(`The film keeps its old shape, now <b>${pct(e)}</b> too long. Dip it again and it finds the dashed one.`, `肥皂膜还守着原来的形状，已经长出 <b>${pct(e)}</b>。重新蘸一次，它才会找到虚线那个。`)); };
    const setRatio = r => { const was = ratio; ratio = clamp(r, .4, 2.5); if (snapped && aim === null) snapped = 0; if (full(ratio, side) <= 0) { side = !side; bridge = 0; speed = 0; snapped = ratio; trail.push([was, excess(was, !side)]); if (still.matches) bridge = full(ratio, side); } else if (Math.abs(bridge - full(ratio, side)) < .12 || still.matches) bridge = full(ratio, side); trail.push([ratio, excess(ratio, side)]); if (trail.length > 700) trail.shift(); chart.redraw(); tell(); };
    const px = p => [S.w / 2 + p[0] * scale, S.h / 2 + p[1] * scale];
    const S = G.stage(U.area, {
      label: L('Four pegs seen from above, with a soap film joining them', '从上往下看的四根柱子，肥皂膜把它们连在一起'), height: w => small() ? w * .74 : 390, room: 260, resize: (w, h) => { scale = Math.min((w - 40) / 2.4, (h - 30) / 2.4); },
      tick(dt) {
        let moving = false; if (aim !== null) { const d = Math.log(aim / ratio), step = .3 * dt; if (Math.abs(d) <= step) { setRatio(aim); aim = null; } else setRatio(ratio * Math.exp(Math.sign(d) * step)); moving = true; }
        const goal = full(ratio, side); if (Math.abs(goal - bridge) > .0005 || Math.abs(speed) > .001) { speed += ((goal - bridge) * 260 - speed * 22) * dt; bridge += speed * dt; moving = true; } else { bridge = goal; speed = 0; } return moving;
      },
      lines: () => film(side, bridge).lines.map(([a, b]) => ({ a: px(a), b: px(b), color: ONE, text: C.dist(a, b).toFixed(3) })),
      draw(x) { const F = film(side, bridge); if (excess(ratio, side) > .0005) film(!side, full(ratio, !side)).lines.forEach(([a, b]) => pen.line(x, px(a), px(b), { dash: [4, 4], w: 1 })); F.lines.forEach(([a, b]) => pen.line(x, px(a), px(b), { color: ONE, w: 2.5 })); F.P.forEach((p, i) => pen.town(x, px(p), { hot: hands[i] && hands[i].hot, r: 6 })); }
    });
    // The film's memory: two valleys that overlap. The blue line is where this film has been.
    const beside = U.side(); beside.append(el('p', 'q-label', L('How much too long the film is', '肥皂膜比最短的长多少')));
    const chart = G.stage(beside, {
      label: L('How much longer the film is than the shortest network, for every shape of the frame', '不同框架形状下，肥皂膜比最短网络长多少'), fixed: true, height: () => small() ? 104 : 150,
      draw(x, W, H) {
        const X = r => 34 + (Math.log(r) + .92) / 1.84 * (W - 42), Y = e => H - 24 - e / .16 * (H - 34); for (const e of [0, .05, .1, .15]) { pen.line(x, [34, Y(e)], [W, Y(e)], { color: HAIR, w: 1 }); if (e === 0 || e === .15 || H > 120) pen.text(x, e * 100 + '%', [0, Y(e)], { align: 'left', color: FAINT }); }
        for (const s of [true, false]) { x.strokeStyle = GREY; x.lineWidth = 1; x.beginPath(); for (let k = 0; k <= 80; k++) { const r = Math.exp(-.916 + 1.832 * k / 80); if (full(r, s) >= -1e-3) x.lineTo(X(r), Y(excess(r, s))); } x.stroke(); }
        x.strokeStyle = ONE; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath(); trail.forEach(([r, e]) => x.lineTo(X(r), Y(e))); x.stroke(); pen.dot(x, [X(ratio), Y(excess(ratio, side))], 4.5, ONE); pen.text(x, L('wide frame', '宽框架'), [34, H - 7], { align: 'left', color: FAINT }); pen.text(x, L('tall frame', '高框架'), [W, H - 7], { align: 'right', color: FAINT });
      }
    });
    const dip = () => { aim = null; const s = ratio <= 1; if (s !== side) { side = s; bridge = still.matches ? full(ratio, side) : .02; speed = 0; } snapped = 0; trail = [[ratio, excess(ratio, side)]]; chart.redraw(); tell(); S.redraw(); }, to = r => { S.quiet(); if (still.matches) { setRatio(r); aim = null; } else aim = r; S.redraw(); };
    G.button(U.bar, L('Stretch until it snaps', '一直拉到它断开'), () => to(side ? 1.86 : .54), 'q-go'); G.button(U.bar, L('Dip it again', '重新蘸一次'), dip);
    const hands = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b], i) => S.handle({ label: L(`Peg ${i + 1}. Move it with the arrow keys to reshape the frame`, `柱子 ${i + 1}，用方向键改变框架`), size: 48, get: () => { const [w, h] = size(ratio); return px([a * w / 2, b * h / 2]); }, set: q => { aim = null; setRatio(clamp(Math.max(.15, b * (q[1] - S.h / 2) / scale) / Math.max(.15, a * (q[0] - S.w / 2) / scale), .4, 2.5)); } }));
    trail.push([ratio, excess(ratio, side)]); tell();
    return s => { if (s.from) { aim = null; snapped = 0; side = s.ratio >= s.from; ratio = s.from; bridge = full(ratio, side); speed = 0; trail = []; setRatio(ratio); } to(s.ratio); };
  }

  // ---- 3. The hunt for a better trick ------------------------------------------------------------------------------
  function huntFig(fig) {
    const GUESS = C.R3 / 2;
    // What had been proved about the ratio, when, and by whom.
    const FLOORS = [[.5, L('1968', '1968 年'), 'E. F. Moore'], [1 / C.R3, L('1976', '1976 年'), L('Graham and Hwang', '葛立恒与黄光明')], [.74309, L('1978', '1978 年'), L('Chung and Hwang', '金芳蓉与黄光明')], [.8, L('1983', '1983 年'), L('Du and Hwang', '堵丁柱与黄光明')], [.82416, L('1985', '1985 年'), L('Chung and Graham', '金芳蓉与葛立恒')], [.8559, L('January 2026', '2026 年 1 月'), L('Ke and others', 'Ke 等人')], [.8564, L('November 2026', '2026 年 11 月'), 'Tomar'], [GUESS, L('December 2026', '2026 年 12 月'), L('the theorem', '定理')]];
    const lat = (l, k, x, y) => l.map(([r, s]) => { const p = C.spot(r, s); return [x + p[0] * k, y + p[1] * k]; }), ring = n => Array.from({ length: n }, (_, k) => [.8 + .46 * Math.cos(Math.PI / 2 + k * 2 * Math.PI / n), .48 + .46 * Math.sin(Math.PI / 2 + k * 2 * Math.PI / n)]);
    const sets = { triangle: lat([[0, 0], [1, 0], [0, 1]], .9, .35, .08), square: [[.4, .1], [1.2, .1], [1.2, .9], [.4, .9]], zigzag: lat([[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]], .66, .14, .2), hexagon: ring(6), start: [[.07, .2], [.61, .96], [.93, .04], [1.53, .8]] };
    const U = G.build(fig), v = view(), move = glide(), rule = glide(500); let P = sets.start.map(p => p.slice()), sol, low = 1, year = 4, worker = null, hunting = false, hands = [], seed = 3;
    const solve = () => { sol = { smt: C.smt(P), mst: C.mst(P) }; sol.q = Math.min(1, sol.smt.length / sol.mst.length); tell(); };
    const tell = () => {
      low = Math.min(low, sol.q); const [b, when, who] = FLOORS[year], q = sol.q, r = `<b>${q.toFixed(4)}</b>`;
      const head = hunting ? L(`Searching: ratio ${r}. `, `正在搜索，比值 ${r}。`) : q > 1 - 1e-6 ? L('Ratio <b>1</b>. Crossroads are no use to these towns. ', '比值 <b>1</b>，路口帮不上这些城镇。') : q < GUESS + 6e-5 ? L(`Ratio ${r}, the lowest anyone has found. `, `比值 ${r}，没有人找到过更低的。`) : L(`Ratio ${r}: crossroads save ${pct(1 - q)}. `, `比值 ${r}，路口省下 ${pct(1 - q)}。`);
      U.say(head + (year === 7 ? L('Since December 2026 there are proofs that nothing goes lower.', '2026 年 12 月起，有证明说明不会更低。') : L(`Proved by ${when}: never below ${b.toFixed(4)}.`, `${when}已经证明：不会低于 ${b.toFixed(4)}。`))); mine.textContent = low.toFixed(4);
    };
    const pick = G.tabs(U.top, L('Known shapes', '现成的形状'), [['triangle', L('Triangle', '三角形')], ['square', L('Square', '正方形')], ['zigzag', L('Zigzag', '之字形')], ['hexagon', L('Hexagon', '六边形')]], k => load(sets[k]));
    const S = G.stage(U.area, {
      label: L('Towns joined once by straight grey links and once by a shorter blue network with crossroads', '城镇一次用灰线直连，一次用带路口的更短的蓝色网络连接'), height: w => small() ? w * .7 : 370, room: 350, resize: (w, h) => v.fit(w, h, 24),
      tick(dt, now) { if (!move.step(now)) return false; const m = move.value; P = P.map((_, i) => [m[i * 2], m[i * 2 + 1]]); solve(); gauge.redraw(); return true; },
      lines: () => { const A = { P, steiner: sol.smt.steiner }, one = (e, color) => ({ a: v.px(C.at(A, e[0])), b: v.px(C.at(A, e[1])), color, text: C.dist(C.at(A, e[0]), C.at(A, e[1])).toFixed(3) }); return [...sol.smt.edges.map(e => one(e, ONE)), ...sol.mst.edges.map(e => one(e, INK))]; },
      draw(x) {
        const q = P.map(v.px), A = { P: q, steiner: sol.smt.steiner.map(v.px) }; sol.mst.edges.forEach(([a, b]) => pen.line(x, ...(both(sol.smt.edges, a, b) ? beside(q[a], q[b], 4) : [q[a], q[b]])));
        sol.smt.edges.forEach(([a, b]) => pen.line(x, C.at(A, a), C.at(A, b), { color: ONE, w: 2 })); A.steiner.forEach(p => pen.dot(x, p, 4, '#fff', ONE, 2)); q.forEach((p, i) => pen.town(x, p, { hot: hands[i] && hands[i].hot }));
      },
      // A tap on open ground adds a town.
      tap(p) { if (P.length > 5) return; stop(); P = [...P, apart(P, -1, v.at(p), .1)]; move.set(P.flat()); pick.set(''); grips(); solve(); all(); }
    });
    // The ratio on a line: what had been ruled out, the guess of 1968, and the reader's towns.
    const from = () => FLOORS[year][0] >= .8 ? .75 : .5;
    const gauge = G.stage(U.area, {
      label: L('A line of ratios with the part that was ruled out, the guess of 1968 and your ratio', '比值数轴，标着已经排除的部分、1968 年的猜测和你的比值'), fixed: true, height: () => 92, tick: (dt, now) => rule.step(now),
      draw(x, w) {
        const [f, lo] = rule.value, X = r => 8 + (r - lo) / (1 - lo) * (w - 16), Y = 44, fx = X(f), gx = X(GUESS), qx = X(sol.q); x.fillStyle = '#eceae6'; x.fillRect(X(lo), Y - 13, fx - X(lo), 13); pen.line(x, [X(lo), Y], [X(1), Y], { color: LINE, w: 1 });
        for (let k = 50; k <= 100; k += lo > .7 ? 5 : 10) if (k / 100 >= lo - 1e-6) { pen.line(x, [X(k / 100), Y], [X(k / 100), Y + 4], { color: LINE, w: 1 }); pen.text(x, (k / 100).toFixed(lo > .7 ? 2 : 1), [clamp(X(k / 100), 14, w - 14), Y + 14], { color: FAINT }); }
        pen.line(x, [fx, Y - 13], [fx, Y + 36], { color: SOFT, w: 1 }); pen.line(x, [gx, Y - 13], [gx, Y + 36], { color: ONE, w: 1 }); x.font = `400 12px sans-serif`; const gap = L('unknown', '未知'); if (gx - fx > 58) pen.text(x, gap, [(fx + gx) / 2, Y - 7], { color: FAINT, edge: false });
        const out = L(`ruled out below ${f.toFixed(4)}`, `${f.toFixed(4)} 以下已排除`); if (fx > 160) pen.text(x, out, [fx - 6, Y + 33], { align: 'right' }); else pen.text(x, f.toFixed(4), [fx - 5, Y + 33], { align: 'right' }); const room = w - gx > 110; pen.text(x, L('guess of 1968', '1968 年的猜测'), [gx + 6, Y + 33], { align: 'left', color: ONE, alpha: room ? 1 : 0 });
        const t = 'S ÷ M = ' + sol.q.toFixed(4); pen.line(x, [qx, 18], [qx, Y], { color: ONE, w: 2 }); pen.dot(x, [qx, Y], 5, ONE); pen.text(x, t, [clamp(qx, 58, w - 58), 9], { color: ONE, size: 13, weight: 500 });
      }
    });
    const all = () => { S.redraw(); gauge.redraw(); };
    const stop = () => { if (hunting) { hunting = false; worker && worker.postMessage({ stop: true }); roll.textContent = SEARCH; tell(); } }, SEARCH = L('Nudge downhill', '往下推');
    const grips = () => { hands.forEach(h => h.remove()); hands = P.map((_, i) => S.handle({ label: L(`Town ${i + 1}. Move it with the arrow keys`, `城镇 ${i + 1}，用方向键移动`), get: () => P[i] && v.px(P[i]), set: p => { stop(); P[i] = apart(P, i, v.at(p), .1); move.set(P.flat()); pick.set(''); solve(); all(); } })); };
    const load = Q => { stop(); S.quiet(); const same = Q.length === P.length, old = P; P = Q.map((q, i) => (same ? old[i] : q).slice()); move.set(P.flat()); if (same) move.to(Q.flat()); if (!move.busy) P = Q.map(q => q.slice()); grips(); solve(); all(); };
    const start = () => {
      if (hunting) { stop(); all(); return; } hunting = true; S.quiet(); pick.set(''); roll.textContent = L('Stop', '停下'); seed++; tell();
      const got = d => { if (!hunting || !d.hunting || d.P.length !== P.length) return; P = d.P; move.set(P.flat()); sol = { smt: d.smt, mst: d.mst, q: Math.min(1, d.smt.length / d.mst.length) }; if (d.done) stop(); tell(); all(); };
      // Without a worker, take one step per frame here.
      const slow = () => { const r = C.random(seed); let step = .1; (function go() { if (!hunting) return; const h = C.hunt(P, step, r, .1); step = h.stuck ? step * .8 : Math.min(.12, step * 1.15); got({ hunting: true, done: step < 2e-4, P: h.P, smt: C.smt(h.P), mst: C.mst(h.P) }); requestAnimationFrame(go); })(); };
      try { if (!worker) { worker = new Worker(near('proof-steiner-core.js')); worker.onerror = () => { worker = null; slow(); }; } worker.onmessage = e => got(e.data); worker.postMessage({ hunt: P, apart: .1, seed }); } catch (e) { worker = null; slow(); }
    };
    const roll = G.button(U.bar, SEARCH, start, 'q-go'); U.bar.append(el('span', 'q-label', L('Drag a town, or tap open ground to add one, up to six.', '拖动城镇；点空白处可以再加一座，最多六座。')));
    const years = U.more(L('What had been proved, year by year', '哪一年证明到了哪里')); years.className = 'st-years'; years.innerHTML = G.table([L('Proved by', '截至'), L('Never below', '不会低于'), L('Who', '谁')], FLOORS.map(([b, when, who]) => [`<button type="button">${when}</button>`, b.toFixed(4), who]).concat([[L('Your lowest so far', '你目前找到的最低值'), '<span></span>', '']]));
    const rows = [...years.querySelectorAll('button')], mine = years.querySelector('td span'), show = k => { year = k; rule.to([FLOORS[k][0], from()]); rows.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === k)); b.closest('tr').classList.toggle('on', i === k); }); tell(); gauge.redraw(); }; rows.forEach((b, i) => b.addEventListener('click', () => show(i)));
    rule.set([FLOORS[year][0], from()]); solve(); show(year); move.set(P.flat()); grips(); all();
    return s => { if (s.set) { load(sets[s.set]); pick.set(s.set); } if (s.year !== undefined) show(s.year); if (s.roll) { if (P.length !== 5) load([[.2, .3], [.55, .85], [.8, .2], [1.15, .8], [1.42, .35]]); if (!hunting) start(); } all(); };
  }

  // ---- 4. The region that jumped -------------------------------------------------------------------------------------
  function jumpFig(fig) {
    const FAR = .2, BEFORE = C.jump(1e-7).inner, STEP = C.jump(0).inner.length - BEFORE.length, U = G.build(fig), slide = glide(1500); let t = .12, keep = false, J, torn = 1, s = 100, ox = 0, oy = 0; slide.set([t]);
    const px = p => [ox + p[0] * s, oy - p[1] * s], split = () => J.split ? ease(torn) : 0;
    const tell = () => { const n = J.inner.length.toFixed(4); U.say(t > 0 ? L(`Links inside the shaded region: <b>${n}</b>. As p comes closer, this shrinks smoothly.`, `在浅色区域内，城镇之间的连线长 <b>${n}</b>。p 越靠近，它就平滑地变短。`) : keep ? L(`No jump: <b>${n}</b>. But for other networks, a kept region doesn't hold the regions of its pieces.`, `不跳了：<b>${n}</b>。但在另一些网络里，这样留下的区域装不下它各部分的区域。`) : L(`Contact. Part of the region is gone, and the link B–C with it. The length jumps from 1.9675 to <b>${n}</b>.`, `碰上了。区域少了一块，B 到 C 的连线也没了，长度从 1.9675 跳到 <b>${n}</b>。`)); };
    const work = () => { const was = J && J.split; J = C.jump(t, keep); if (J.split && !was) torn = still.matches ? 1 : 0; tell(); if (chart) chart.redraw(); S && S.redraw(); };
    let S, chart; J = C.jump(t, keep);
    S = G.stage(U.area, {
      label: L('Four towns joined by blue roads, with a shaded region around them. Pull the top town down to the crossroads.', '四座城镇由蓝色的路相连，周围是一片浅色区域。把上面的城镇拉到路口。'), height: w => small() ? w * .74 : 380, room: 260,
      resize(w, h) { const P = J.P.slice(1).concat([[0, FAR]]), xs = P.map(p => p[0]), ys = P.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys); s = Math.min((w - 60) / (b - a), (h - 60) / (d - c)); ox = w / 2 - (a + b) / 2 * s; oy = h / 2 + (c + d) / 2 * s; },
      tick(dt, now) { const a = slide.step(now), b = J.split && torn < 1; if (b) { torn = Math.min(1, torn + dt / .5); chart.redraw(); } if (a) { t = slide.value[0] < 1e-4 ? 0 : slide.value[0]; work(); } return a || b; },
      lines: () => { const A = { P: J.P, steiner: J.steiner }, one = (e, color) => ({ a: px(C.at(A, e[0])), b: px(C.at(A, e[1])), color, text: C.dist(C.at(A, e[0]), C.at(A, e[1])).toFixed(4) }); return [...J.edges.map(e => one(e, ONE)), ...J.inner.edges.map(e => one(e, INK))]; },
      draw(x) {
        const q = J.P.map(px), A = { P: q, steiner: J.steiner.map(px) }, a = split(), off = '#f0eeea';
        // The region, and the piece of it that fades when the network splits.
        if (J.split && a < 1) { x.globalAlpha = 1 - a; pen.shape(x, [0, 1, 2, 3].map(i => q[i]), off); x.globalAlpha = 1; } J.regions.forEach(R => R.length > 2 && pen.shape(x, R.map(i => q[i]), off));
        J.inner.edges.forEach(([i, j]) => pen.line(x, ...(both(J.edges, i, j) ? beside(q[i], q[j], i === 0 ? 4 : -4) : [q[i], q[j]]), { color: SOFT, alpha: J.split && (i === 3 || j === 3) ? a : 1 })); J.edges.forEach(([i, j]) => pen.line(x, C.at(A, i), C.at(A, j), { color: ONE, w: 2 }));
        if (J.split) { pen.line(x, q[2], q[3], { color: SOFT, alpha: 1 - a }); pen.line(x, q[2], q[3], { color: TWO, dash: [4, 4], alpha: a }); pen.text(x, L('not allowed any more', '现在不许走了'), C.add(middle([q[2], q[3]]), [0, 16]), { color: TWO, alpha: a }); }
        A.steiner.forEach((p, i) => { if (i || t > .012) pen.dot(x, p, 4, '#fff', ONE, 2); }); const mid = middle(q); q.forEach((p, i) => pen.town(x, p, { name: 'pABC'[i], from: i ? mid : [p[0] - 1, p[1] + 3], hot: !i && hand.hot }));
      }
    });
    const side = U.side(); side.append(el('p', 'q-label', L('Length of the links inside the region', '区域内连线的长度')));
    chart = G.stage(side, {
      label: L('The length of the links inside the region, as p moves from far to touching', 'p 从远到近时，区域内连线的长度'), fixed: true, height: () => small() ? 108 : 160,
      draw(x, W, H) {
        // Near contact the scale closes in, so that the step is easy to see.
        const top = mix(2.05, 2.15, clamp((t - .012) / .06)), low = 1.95, X = k => 32 + (FAR - k) / FAR * (W - 72), Y = l => 8 + (top - l) / (top - low) * (H - 34), a = split(); for (const l of [2, 2.05, 2.1]) { if (l > top || l === 2.05 && top > 2.08) continue; pen.line(x, [32, Y(l)], [W, Y(l)], { color: HAIR, w: 1 }); pen.text(x, l.toFixed(top > 2.08 ? 1 : 2), [0, Y(l)], { align: 'left', color: FAINT }); }
        pen.text(x, L('p far', 'p 在远处'), [32, H - 7], { align: 'left', color: FAINT }); pen.text(x, L('touching', '碰上'), [Math.min(W, X(0) + 24), H - 7], { align: 'right', color: FAINT });
        const curve = (from, to, color, w) => { x.strokeStyle = color; x.lineWidth = w; x.beginPath(); for (let k = 0; k <= 60; k++) { const d = mix(from, to, k / 60) + 1e-7; x.lineTo(X(d), Y(C.jump(d).inner.length)); } x.stroke(); }; x.save(); x.beginPath(); x.rect(32, 0, W, H - 20); x.clip(); curve(FAR, 0, LINE, 1); curve(FAR, t, SOFT, 1.5); x.restore();
        const e = Y(BEFORE.length), y = J.split ? Y(BEFORE.length + STEP * a) : Y(J.inner.length); if (J.split) { pen.line(x, [X(0), e], [X(0), y], { color: TWO, w: 2 }); pen.dot(x, [X(0), e], 3.5, '#fff', TWO); pen.text(x, '+' + STEP.toFixed(3), [X(0), y - 14], { color: TWO, size: 13, weight: 500, alpha: a }); } pen.dot(x, [X(t), y], 4.5, J.split ? TWO : SOFT);
      }
    });
    const run = () => { S.quiet(); if (t < .02) { t = FAR; slide.set([t]); work(); } slide.to([0]); if (!slide.busy) { t = 0; work(); } S.redraw(); };
    G.button(U.bar, L('Pull p to the crossroads', '把 p 拉到路口'), run, 'q-go'); const which = G.tabs(U.bar, L('What happens to the region at the end', '最后区域怎么办'), [['pieces', L('Split the region', '把区域拆开')], ['keep', L('Keep the region', '保留整块区域')]], k => { keep = k === 'keep'; work(); }); which.set('pieces');
    const hand = S.handle({ label: L('Town p. Move it with the up and down arrow keys', '城镇 p，用上下方向键移动'), size: 52, step: 6, get: () => px([0, t]), set: p => { t = clamp((oy - p[1]) / s, 0, FAR); if (t < .008) t = 0; slide.set([t]); work(); } });
    work(); return g => { S.quiet(); if (g.keep !== undefined) { keep = g.keep; which.set(keep ? 'keep' : 'pieces'); } if (g.t !== undefined) { if (g.t === 0 && t < .02) { t = .12; slide.set([t]); } slide.to([g.t]); if (!slide.busy) t = g.t; } work(); };
  }

  // ---- 5. The folded roof ------------------------------------------------------------------------------------------------
  // Cut the map into panels and work out how high every corner stands on the roof and on the dropped cloth.
  function plan(P) {
    const s = C.smt(P), n = P.length; if (s.parts !== 1 || s.steiner.length !== n - 2) return null; const T = { P, steiner: s.steiner, edges: s.edges }, F = C.lift(T); if (!C.drawable(T, F)) return null; const H = C.sheet(T), Q = H.Q, M = .2;
    const xs = Q.map(p => p[0]), ys = Q.map(p => p[1]), box = [Math.min(...xs) - M, Math.min(...ys) - M, Math.max(...xs) + M, Math.max(...ys) + M], W = box[2] - box[0], D = box[3] - box[1];
    // The crease at each town runs on to the edge of the map; u is how far round the edge it lands, counterclockwise.
    const ends = Q.map((p, i) => { const d = H.out[i], t = Math.min(...[[d[0] > 0 ? box[2] : box[0], 0], [d[1] > 0 ? box[3] : box[1], 1]].map(([w, k]) => Math.abs(d[k]) < 1e-9 ? 9 : (w - p[k]) / d[k])), e = C.add(p, C.mul(d, t)); const near = (a, b) => Math.abs(a - b) < 1e-6; return { p: e, u: near(e[1], box[1]) ? e[0] - box[0] : near(e[0], box[2]) ? W + e[1] - box[1] : near(e[1], box[3]) ? W + D + box[2] - e[0] : 2 * W + D + box[3] - e[1] }; });
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (j !== i && (j > i && C.crossing(Q[i], ends[i].p, Q[j], ends[j].p) || (j + 1) % n !== i && C.crossing(Q[i], ends[i].p, Q[j], Q[(j + 1) % n]))) return null;
    // Turn the tilts upside down so roads become ridges, and level the roof so all sides fall away about equally.
    let c = [0, 0]; for (let k = 1; k < 400; k++) { const far = H.y.reduce((a, b) => C.dist(b, c) > C.dist(a, c) ? b : a); c = C.add(c, C.mul(C.sub(far, c), 1 / (k + 1))); }
    const corners = [[box[2], box[1]], [box[2], box[3]], [box[0], box[3]], [box[0], box[1]]], at = [W, W + D, 2 * W + D, 2 * W + 2 * D], per = 2 * (W + D), tris = [], rims = [], roof = (i, X) => -(C.dot(H.y[i], X) + H.k[i] - C.dot(c, X)), cloth = (f, X) => -(C.dot(f.v, X) + H.z[f.tri[0]] - C.dot(f.v, Q[f.tri[0]]) - C.dot(c, X));
    const area = p => { let a = 0; p.forEach((q, i) => { a += C.cross(q, p[(i + 1) % p.length]); }); return a / 2; };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = ends[i].u; let b = ends[j].u; if (b < a) b += per; const rim = []; for (let k = 0; k < 8; k++) { const u = at[k % 4] + (k > 3 ? per : 0); if (u > a + 1e-9 && u < b - 1e-9) rim.push(corners[k % 4]); }
      const O = [Q[i], ends[i].p, ...rim, ends[j].p, Q[j]]; if (area(O) < 0) return null; for (const t of C.triangulate(O)) tris.push(t.map(k => ({ p: O[k], a: roof(i, O[k]), b: roof(i, O[k]) }))); rims.push(O.slice(1, -1).map(p => ({ p, z: roof(i, p) })));
      let I = H.paths[i].map(H.pos); if (area(I) < 0) I = I.reverse(); if (Math.abs(area(I)) < 1e-9) continue;
      for (const t of C.triangulate(I)) for (const f of H.faces) {
        if (!f.tri) continue; let poly = t.map(k => I[k]); const V = f.tri.map(k => Q[k]);
        for (let e = 0; e < 3 && poly.length; e++) { const u = V[e], w = C.sub(V[(e + 1) % 3], u), side = q => C.cross(w, C.sub(q, u)), out = []; poly.forEach((q, k) => { const r = poly[(k + 1) % poly.length], x = side(q), y = side(r); if (x >= -1e-12) out.push(q); if (x > 1e-12 && y < -1e-12 || x < -1e-12 && y > 1e-12) out.push(C.add(q, C.mul(C.sub(r, q), x / (x - y)))); }); poly = out; }
        for (let k = 2; k < poly.length; k++) { const three = [poly[0], poly[k - 1], poly[k]]; if (Math.abs(area(three)) > 1e-9) tris.push(three.map(q => ({ p: q, a: roof(i, q), b: cloth(f, q) }))); }
      }
    }
    const low = Math.min(...tris.flat().map(v => v.a)); tris.flat().forEach(v => { v.a -= low; v.b -= low; }); rims.flat().forEach(v => { v.z -= low; });
    const zOf = v => -(H.h.get(v) - C.dot(c, H.pos(v))) - low;
    return { box, tris, rims, towns: H.order.map(v => ({ v, p: H.pos(v), z: zOf(v) })), joints: s.steiner.map((p, i) => ({ p, z: zOf('s' + i) })), roads: s.edges.map(([a, b]) => ({ i: a, j: b, a: H.pos(a), b: H.pos(b), za: zOf(a), zb: zOf(b), d: C.dist(H.pos(a), H.pos(b)), dv: 1 })), creases: H.edges.filter(e => e.dv > 1e-6).map(e => ({ i: H.order[e.i], j: H.order[e.j], a: Q[e.i], b: Q[e.j], za: zOf(H.order[e.i]), zb: zOf(H.order[e.j]), d: e.d, dv: e.dv })), L: H.edges.reduce((s, e) => s + e.d * e.dv, 0) };
  }
  function fold(fig) {
    const U = G.build(fig), RISE = .8, GROW = 1.9, f3 = n => n.toFixed(3); let P = C.sets.five.map(p => p.slice()), D = plan(P), way = 1, aim = null, chosen = 'five', angle = 0, hands = [];
    // One number runs the show: 0 is flat, 1 the roof, 2 the taut cloth. On the way from 1 to 2 the posts under the
    // crossroads go first, then the cloth sinks, and the new creases are drawn from town to town, one after another.
    const smooth = t => t * t * (3 - 2 * t), up = () => clamp(way), late = () => clamp(way - 1), posts = () => 1 - smooth(clamp(late() / .2)), sag = () => smooth(clamp((late() - .14) / .6)), drawn = i => smooth(clamp((late() - .42 - .4 * i / D.creases.length) / .18));
    const wide = () => (D.box[2] + D.box[0]) / 2, deep = () => (D.box[3] + D.box[1]) / 2, place = (p, z) => [(p[0] - wide()) * GROW, z * RISE * up() * GROW, -(p[1] - deep()) * GROW], towards = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
    // A camera that looks at the middle of the map from `far` away, `tilt` radians above it; and back from the canvas to a level.
    const tilt = .92, cu = Math.cos(tilt), su = Math.sin(tilt), look = .36, far = 6, fit = { k: 1, x: 0, y: 0 };
    const spin3 = p => { const sa = Math.sin(angle), ca = Math.cos(angle), y = p[1] - look, x = p[0] * ca - p[2] * sa, f = p[0] * sa + p[2] * ca, d = far - (f * cu + y * su); return [x / d, -(y * cu - f * su) / d, d]; }, project = p => { const q = spin3(p); return [fit.x + q[0] * fit.k, fit.y + q[1] * fit.k, q[2]]; };
    const onto = (q, level) => { const x = (q[0] - fit.x) / fit.k, v = (fit.y - q[1]) / fit.k, sa = Math.sin(angle), ca = Math.cos(angle), eye = [sa * cu * far, su * far + look, ca * cu * far], dir = [x * ca - cu * sa - v * su * sa, -su + v * cu, -x * sa - cu * ca - v * su * ca], t = (level - eye[1]) / dir[1]; return [eye[0] + dir[0] * t, eye[2] + dir[2] * t]; };
    // Keep the raised roof and the ground under it just inside the canvas, from whatever side it is seen.
    const frame = () => { const at = (p, z) => spin3([(p[0] - wide()) * GROW, z * RISE * GROW, -(p[1] - deep()) * GROW]), all = [...D.rims.flat().flatMap(v => [at(v.p, v.z), at(v.p, 0)]), ...D.towns.map(t => at(t.p, t.z))], xs = all.map(p => p[0]), ys = all.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys); fit.k = Math.min((S.w - 12) / (b - a), (S.h - 30) / (d - c)); fit.x = S.w / 2 - (a + b) / 2 * fit.k; fit.y = S.h / 2 + 7 - (c + d) / 2 * fit.k; };
    // Between roof and cloth the height is an even blend, so ridges lose exactly as much sharpness as the new creases gain.
    const tell = () => {
      const u = sag(), roads = D.L * up() * (1 - u), links = D.L * up() * u;
      U.say(way < .02 ? L(`A flat map: ${P.length} towns and their shortest network, <b>${f3(D.L)}</b> long.`, `一张平铺的地图：${P.length} 座城镇和它们最短的路网，全长 <b>${f3(D.L)}</b>。`) : way < .98 ? L('Going up. Every road becomes a ridge, all equally sharp.', '正在升起。每条路都变成屋脊，而且一样锐。') : way < 1.02 ? L(`Every road is a ridge of sharpness 1, so length times sharpness adds up to <b>${f3(D.L)}</b>, the length of the roads.`, `每条路都是锐度为 1 的屋脊，长度乘锐度加起来是 <b>${f3(D.L)}</b>，正好是路的总长。`) : way < 1.98 ? L(`The crossroads let go. ${f3(roads)} + ${f3(links)} is still <b>${f3(D.L)}</b>.`, `路口松手了。${f3(roads)} + ${f3(links)} 仍是 <b>${f3(D.L)}</b>。`) : L(`Every crease now runs from town to town, and the total is still <b>${f3(links)}</b>.`, `现在每条折痕都从城镇通到城镇，总数仍是 <b>${f3(links)}</b>。`));
      sums[0].textContent = f3(roads); sums[1].textContent = f3(links); [...bar.children].forEach((e, i) => { const n = D.roads.length, c = D.creases[i - n], v = i < n ? D.roads[i].d * up() * (1 - u) : c ? c.d * c.dv * up() * u : D.L * (1 - up()); e.style.flexGrow = v.toFixed(4); e.hidden = v < .002; });
      next.textContent = way < 1 && aim !== 0 ? L('Raise the roads', '把路抬高') : way < 2 && aim !== 0 ? L('Drop the cloth', '让布落下') : L('Lay it flat', '铺平'); if (aim === 0 && way < .02) next.textContent = L('Raise the roads', '把路抬高'); if (document.activeElement !== run || aim !== null) run.value = way;
    };
    const kinds = G.tabs(U.top, L('Number of towns', '城镇数目'), ['three', 'five', 'six'].map(k => [k, L(`${COUNT[k]} towns`, `${COUNT[k]} 座城镇`)]), k => load(k)); kinds.set('five');
    let S; S = G.stage(U.area, {
      label: L('A map that rises into a roof along its roads, then drops until it is taut over the towns. Turn it with the left and right arrow keys.', '一张地图沿着道路升起变成屋顶，再落下来绷在城镇上。用左右方向键转动。'), height: w => small() ? w * .74 : 430, room: 330,
      tick(dt) { if (aim === null) return false; const d = aim - way, s = dt * (Math.max(way, aim) > 1 && aim ? .6 : 1.3); if (Math.abs(d) <= s) { way = aim; aim = null; } else way += Math.sign(d) * s; tell(); return true; },
      lines: () => { const at = e => ({ a: project(place(e.a, e.za)), b: project(place(e.b, e.zb)) }), said = e => way < .02 ? L(`length ${f3(e.d)}`, `长 ${f3(e.d)}`) : L(`length ${f3(e.d)} × sharpness ${e.dv.toFixed(2)}`, `长 ${f3(e.d)} × 锐度 ${e.dv.toFixed(2)}`); return way > 1.98 ? D.creases.map(e => ({ ...at(e), text: said(e) })) : way < 1.02 ? D.roads.map(e => ({ ...at(e), color: ONE, text: said(e) })) : []; },
      draw(x) {
        frame(); const u = sag(), post = posts(), ground = [[0, 1], [2, 1], [2, 3], [0, 3]].map(([a, b]) => project(place([D.box[a], D.box[b]], 0))); if (way > .02) pen.shape(x, ground, null, HAIR);
        // Flat panels, a little darker the more they turn away.
        D.tris.map(t => { const w = t.map(v => place(v.p, mix(v.a, v.b, u))), a = C3(w[0], w[1]), b = C3(w[0], w[2]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1, s = Math.abs(-.45 * n[0] + .85 * n[1] + .28 * n[2]) / l, q = w.map(project), g = clamp((.93 - s) / .75) * up(); return { q, z: q[0][2] + q[1][2] + q[2][2], c: `rgb(${[247, 246, 244].map((v, i) => Math.round(v - g * [44, 45, 48][i])).join()})` }; }).sort((a, b) => b.z - a.z).forEach(({ q, c }) => pen.shape(x, q, c, c, .8));
        D.rims.forEach(r => { for (let k = 1; k < r.length; k++) pen.line(x, project(place(r[k - 1].p, r[k - 1].z)), project(place(r[k].p, r[k].z)), { color: LINE, w: 1 }); }); D.towns.forEach((t, i) => pen.line(x, project(place(t.p, t.z)), project(place(D.rims[i][0].p, D.rims[i][0].z)), { color: LINE, w: 1 }));
        // The posts that hold it up, seen through the cloth.
        [...D.towns, ...D.joints].forEach((t, i) => { const p = place(t.p, t.z), k = i < D.towns.length ? 1 : post; if (k > .02 && up() > .02) pen.line(x, project([p[0], 0, p[2]]), project([p[0], p[1] * k, p[2]]), { color: GREY, w: 1, dash: [2, 3] }); });
        // The roof's ridges stay behind in the air, dashed, so the drop can be seen.
        const gone = late() > .1; D.roads.forEach(r => pen.line(x, project(place(r.a, r.za)), project(place(r.b, r.zb)), gone ? { color: ONE, w: 1, dash: [4, 4], alpha: .7 } : { color: ONE, w: 2.5 })); D.creases.forEach((c, i) => { const a = place(c.a, c.za), k = drawn(i); if (k > .01) pen.line(x, project(a), project(towards(a, place(c.b, c.zb), k)), { color: INK, w: .8 + 2.4 * c.dv }); });
        if (!gone) D.joints.forEach(t => pen.dot(x, project(place(t.p, t.z)), 4, '#fff', ONE, 2)); const q = D.towns.map(t => project(place(t.p, t.z))), mid = middle(q); D.towns.forEach((t, i) => pen.town(x, q[i], { name: String(t.v + 1), from: mid, hot: hands[t.v] && hands[t.v].hot }));
      }
    });
    const C3 = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    // Turning: a sideways drag anywhere but on a town, or the arrow keys.
    const face = S.canvas; let from = null; const spin = a => { angle = clamp(a, -1.6, 1.6); S.quiet(); S.redraw(); }; face.classList.add('turns'); face.tabIndex = 0;
    face.addEventListener('pointerdown', e => { from = [e.clientX, angle]; }); face.addEventListener('pointermove', e => { if (!from || !e.buttons && e.pointerType === 'mouse') return; if (Math.abs(e.clientX - from[0]) > 6 && !face.hasPointerCapture(e.pointerId)) face.setPointerCapture(e.pointerId); spin(from[1] - (e.clientX - from[0]) * .008); });
    for (const n of ['pointerup', 'pointercancel']) face.addEventListener(n, () => { from = null; }); face.addEventListener('keydown', e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d) { e.preventDefault(); spin(angle + d * .12); } });
    const book = el('div', '', `<div class="st-ledger"><span><b></b> ${L('on the roads', '在路上')}</span><span>${L('from town to town', '在城镇之间')} <b></b></span></div><div class="st-sum" aria-hidden="true"></div>`), bar = book.querySelector('.st-sum'), sums = book.querySelectorAll('b'); U.area.append(book);
    const every = U.more(L('Every crease: length × sharpness', '每条折痕：长度 × 锐度')); every.className = 'st-pair';
    const ledger = () => { bar.textContent = ''; for (let i = 0; i <= D.roads.length + D.creases.length; i++) bar.append(el('i', i < D.roads.length ? 'r' : i < D.roads.length + D.creases.length ? '' : 'n')); const name = v => typeof v === 'number' ? v + 1 : L('crossroads', '路口'), rows = l => l.map(e => [`${name(e.i)} – ${name(e.j)}`, f3(e.d), f3(e.dv), f3(e.d * e.dv)]), sum = [L('Total', '合计'), '', '', `<b>${f3(D.L)}</b>`], cols = [L('length', '长度'), L('sharpness', '锐度'), L('product', '乘积')]; every.innerHTML = G.table([L('Roof', '屋顶'), ...cols], [...rows(D.roads), sum]) + G.table([L('Taut cloth', '绷紧的布'), ...cols], [...rows(D.creases), sum]); };
    const to = w => { S.quiet(); if (still.matches) { way = w; aim = null; } else aim = w; tell(); S.redraw(); }, next = G.button(U.bar, '', () => to(way < .99 ? 1 : way < 1.99 ? 2 : 0), 'q-go');
    const lever = el('label', 'q-slide'), run = el('input'); Object.assign(run, { type: 'range', min: 0, max: 2, step: .01, value: 1 }); run.setAttribute('aria-label', L('From flat, to raised, to dropped', '从平铺，到抬起，再到落下')); lever.append(L('flat', '平铺'), run, L('dropped', '落下')); U.bar.append(lever); run.addEventListener('input', () => { aim = null; way = +run.value; S.quiet(); tell(); S.redraw(); });
    const grips = () => { hands.forEach(h => h.remove()); hands = P.map((_, i) => S.handle({ label: L(`Town ${i + 1}. Move it with the arrow keys`, `城镇 ${i + 1}，用方向键移动`), get: () => { const t = D.towns.find(t => t.v === i); return project(place(t.p, t.z)); }, set: q => {
      const t = D.towns.find(t => t.v === i), w = onto(q, place(t.p, t.z)[1]), goal = [w[0] / GROW + wide(), -w[1] / GROW + deep()], from = P[i];
      // Some places have no single network with a crossroads for every bend. Go as far towards the finger as still works.
      for (const k of [1, .6, .3, .12]) { const some = P.map((p, j) => j === i ? C.add(from, C.mul(C.sub(goal, from), k)) : p); let d = null; try { d = plan(some); } catch (e) { /* not a shape we can draw */ } if (d) { P = some; D = d; chosen = ''; kinds.set(''); ledger(); tell(); return; } }
    } })); };
    const load = k => { P = C.sets[k].map(p => p.slice()); D = plan(P); chosen = k; kinds.set(k); S.quiet(); grips(); ledger(); tell(); S.redraw(); };
    ledger(); grips(); tell(); return s => { if (s.towns && s.towns !== chosen) load(s.towns); if (s.way !== undefined) { if (s.way === 2 && way !== 1 || s.way === way) way = s.way === 2 ? 1 : 0; to(s.way); } };
  }

  // ---- 6. Marbles decide which links to keep ---------------------------------------------------------------------------
  function dice(fig) {
    const OVER = 1e9, STAGGER = .15, HOP = .5, U = G.build(fig), v = view(1.6, 1), rng = C.random(20261213);
    let H, lat, mode = 'fair', last = null, log, bad, cut, holes, chosen = 'five', split = 0, wide = true, board, clock = OVER, shown = 0, hands = [], over = null; // clock: seconds since the last roll
    const load = k => {
      chosen = k; kinds.set(k); H = C.sheet({ P: C.sets[k], ...C.smt(C.sets[k]) }); lat = C.lattice(H); last = null; log = { fair: [], coins: [] }; cut = { fair: 0, coins: 0 }; bad = null; shown = 0; clock = OVER;
      holes = new Map(); H.faces.forEach(f => { f.mix = lat.mix(f.v); for (const key of f.mix.keys()) if (!holes.has(key)) holes.set(key, 'ABCDEFGHIJKLMNOP'[holes.size]); }); H.L = H.edges.reduce((s, e) => s + e.d * e.dv, 0); H.cap = 2 / C.R3 * H.L; H.loose = H.faces.map((f, k) => f.tri ? k : -1).filter(k => k >= 0); H.edges.forEach(e => { e.odds = C.odds(H, e, lat); });
      lay(); grips(); tell(); strip.redraw(); tally(); S.quiet(); S.redraw();
    };
    // The map on one side, the board of tilts on the other. Coins need no board, so then the map has all the room.
    const lay = () => { if (!H || !S.w) return; const w = S.w, h = S.h; wide = w > 560; split = wide ? w * .56 : h * .51; if (!fair()) { v.fit(w, h, wide ? 46 : 38); return; } v.fit(wide ? split : w, wide ? h : split, wide ? 46 : 38); const pts = [...holes.keys()].map(lat.at), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), left = wide ? split + 24 : 0, top = wide ? 26 : split + 22, bw = w - left, bh = h - top, s = Math.min((bw - 70) / Math.max(1, x1 - x0), (bh - 44) / Math.max(1, y1 - y0), 170), cx = left + bw / 2 - s * (x0 + x1) / 2, cy = top + bh / 2 + s * (y0 + y1) / 2; board = { left, top, px: p => [cx + p[0] * s, cy - p[1] * s] }; };
    const count = () => log[mode].length, avg = () => log[mode].reduce((a, b) => a + b, 0) / count(), fair = () => mode === 'fair';
    // When marble k has landed, when link e is decided, and how far along each is.
    const landed = k => { const i = H.loose.indexOf(k); return i < 0 ? 0 : i * STAGGER + HOP; }, decided = e => fair() ? Math.max(...e.f.map(landed)) : H.edges.indexOf(e) * .05, past = (t, d) => last ? clamp((clock - t) / d) : 0, finish = () => Math.max(...H.edges.map(decided)) + .3;
    const tell = (many = 0) => {
      const n = count(); if (!last) { U.say(fair() ? L(`${H.loose.length} loose marble${H.loose.length > 1 ? 's' : ''}, one for each inner panel. Roll, and each drops into a hole nearby.`, `${H.loose.length} 颗松动的弹珠，每颗代表一块内部的面。掷一次，它们各自落进附近的孔。`) : L('Now the marbles are ignored. Each link gets a coin of its own, with the same odds as before.', '现在不管弹珠了。每条连线各抛一枚硬币，概率和刚才一样。')); return; }
      if (fair()) U.say(many ? L(`Average of ${commas(n)} rolls: <b>${avg().toFixed(3)}</b>, under the cap of ${H.cap.toFixed(3)}. Towns cut off: <b>0 times</b>.`, `掷了 ${commas(n)} 次，平均 <b>${avg().toFixed(3)}</b>，低于上限 ${H.cap.toFixed(3)}。有城镇断开：<b>0 次</b>。`) : L(`This roll keeps links of total length <b>${last.length.toFixed(3)}</b>, and every town is still joined.`, `这一次留下的连线总长 <b>${last.length.toFixed(3)}</b>，所有城镇仍然连着。`));
      else U.say(many && cut.coins ? L(`<b>${commas(cut.coins)} of ${commas(n)}</b> tosses cut a town off. Here is one. Each link has the same odds as with marbles.`, `${commas(n)} 次里有 <b>${commas(cut.coins)} 次</b>让城镇断开，这就是其中一次。每条连线的概率和用弹珠时一样。`) : last.linked ? L(`Joined, this time. So far <b>${cut.coins} of ${n}</b> tosses cut a town off.`, `这次连上了。到现在 ${n} 次里有 <b>${cut.coins} 次</b>让城镇断开。`) : L(`A town is cut off. That makes <b>${cut.coins} of ${n}</b> tosses.`, `有城镇断开了。到现在 ${n} 次里有 <b>${cut.coins} 次</b>。`));
    };
    const roll = (n = 1) => {
      const before = count(); for (let k = 0; k < n; k++) { last = fair() ? C.roll(H, rng) : C.coins(H, rng); log[mode].push(last.length); if (!last.linked) { cut[mode]++; bad = last; } }
      // A hundred tosses are there to be compared with marbles, so roll as many of those too if none have been rolled.
      if (n > 1 && !fair() && !log.fair.length) for (let k = 0; k < n; k++) { const r = C.roll(H, rng); log.fair.push(r.length); if (!r.linked) cut.fair++; }
      S.quiet(); if (n > 1) { if (!fair() && bad) last = bad; clock = OVER; shown = still.matches ? count() : before; tell(n); tally(); } else if (still.matches) settle(); else clock = 0; strip.redraw(); S.redraw();
    };
    const settle = () => { clock = OVER; shown = count(); tell(); strip.redraw(); tally(); };
    const kinds = G.tabs(U.top, L('Number of towns', '城镇数目'), Object.keys(COUNT).map(k => [k, L(`${COUNT[k]} towns`, `${COUNT[k]} 座城镇`)]), k => load(k));
    const loose = k => H.loose.indexOf(k), centre = k => v.px(middle(H.faces[k].tri.map(j => H.Q[j])));
    const S = G.stage(U.area, {
      label: L('On one side towns and the possible links between them. On the other a board whose marbles stand for the tilt of each panel.', '一边是城镇和它们之间可用的连线，另一边是棋盘，每颗弹珠代表一块面的倾斜。'), height: w => small() ? w * 1.16 : 350, room: 380, resize: () => lay(),
      tick(dt) { let more = false; if (clock < OVER) { clock += dt; more = true; if (clock > finish()) settle(); } if (clock === OVER && shown < count()) { shown = Math.min(count(), shown + Math.max(1, Math.round((count() - shown) * dt * 5))); strip.redraw(); more = true; } return more; },
      lines: () => H.edges.filter(e => e.dv > 1e-6).map(e => ({ a: v.px(H.Q[e.i]), b: v.px(H.Q[e.j]), text: L(`length ${e.d.toFixed(3)}, kept ${pct(e.odds, 0)} of the time`, `长 ${e.d.toFixed(3)}，留下的机会 ${pct(e.odds, 0)}`) })),
      over(p) { const hole = p && fair() && board ? [...holes.keys()].find(k => C.dist(board.px(lat.at(k)), p) < 18) : null, side = (a, b, q) => C.cross(C.sub(b, a), C.sub(q, a)) > 0, q = p && v.at(p), k = p && fair() && !hole ? H.faces.findIndex(f => { if (!f.tri) return false; const [a, b, c] = f.tri.map(i => H.Q[i]); return side(a, b, q) === side(b, c, q) && side(b, c, q) === side(c, a, q); }) : -1, was = JSON.stringify(over); over = hole ? { hole } : k >= 0 ? { face: k } : null; if (JSON.stringify(over) !== was) S.redraw(); },
      draw(x, w, h) {
        if (!board) return; const mw = wide && fair() ? split : w, mh = wide || !fair() ? h : split, q = H.Q.map(v.px), n = q.length, hi = lit(), done = last && clock === OVER, mid = middle(q);
        x.save(); x.beginPath(); x.rect(0, 0, mw, mh); x.clip(); const reach = Math.max(w, h) * 2;
        const lies = (f, k) => f.tri ? fair() && last && last.corners && past(landed(k), .01) ? last.corners[k] : null : [...f.mix.keys()][0], out = H.out.map((d, i) => [q[i][0] + d[0] * reach, q[i][1] - d[1] * reach]);
        // Panels that belong to the marble or hole pointed at are shaded.
        const shade = pts => pen.shape(x, pts, ONEWASH); if (fair()) H.faces.forEach((f, k) => { if (!(hi.face === k || hi.hole && lies(f, k) === hi.hole)) return; if (f.tri) shade(f.tri.map(i => q[i])); else { const i = f.ext, j = (i + 1) % n, d = C.add(H.out[i], H.out[j]); shade([q[i], out[i], [mid[0] + d[0] * reach, mid[1] - d[1] * reach], out[j], q[j]]); } }); if (fair()) out.forEach((p, i) => pen.line(x, q[i], p, { color: HAIR, w: 1 }));
        H.edges.forEach(e => { if (e.dv < 1e-6) return; const k = past(decided(e), .25), kept = last && last.keep.includes(e), A = q[e.i], B = q[e.j]; if (!last) { pen.line(x, A, B); return; } pen.line(x, A, B, { color: LINE, w: 1, dash: [3, 4] }); pen.line(x, A, B, { alpha: 1 - k }); if (kept) pen.line(x, A, B, { color: INK, w: 2.5, alpha: k }); });
        const lone = done && !last.linked ? islands() : new Set(); q.forEach((p, i) => { pen.town(x, p, { color: lone.has(i) ? TWO : INK }); if (lone.has(i)) { pen.dot(x, p, 10, null, TWO); pen.name(x, [clamp(p[0], 40, mw - 40), p[1]], L('cut off', '断开'), [p[0], mid[1]], 14); } });
        if (fair()) H.faces.forEach((f, k) => { const at = lies(f, k), name = at && holes.get(at); if (f.tri) { const c = centre(k), i = loose(k); marble(x, name ? [c[0] - 9, c[1]] : c, i); if (name) pen.text(x, name, [c[0] + 10, c[1] + .5], { color: INK, size: 14, weight: 500, edge: false }); } else { const i = f.ext, j = (i + 1) % n, m = middle([q[i], q[j]]), d = C.add(H.out[i], H.out[j]), l = C.len(d) || 1; pen.text(x, name, [clamp(m[0] + d[0] / l * 24, 10, mw - 10), clamp(m[1] - d[1] / l * 24, 10, mh - 10)], { color: SOFT, size: 14, edge: false }); } });
        else H.edges.forEach(e => { if (e.dv > 1e-6 && e.odds < .999) pen.text(x, pct(e.odds, 0), middle([q[e.i], q[e.j]]), { color: !last || last.keep.includes(e) ? INK : FAINT, size: 13 }); });
        x.restore(); if (fair()) pegs(x, w, h, hi);
      }
    });
    // What the reader points at: a marble (on the board or on its panel) or a hole.
    const lit = () => { const k = hands.findIndex(h => h.hot); return k >= 0 ? { face: H.loose[k] } : over || {}; };
    const about = k => { const m = [...H.faces[k].mix].sort((a, b) => b[1] - a[1]).map(([key, p]) => `${holes.get(key)} ${Math.round(p * 100)}%`), i = loose(k) + 1; U.say(L(`Marble ${i} stands for panel ${i}. Its odds: <b>${m.join(', ')}</b>.`, `弹珠 ${i} 代表第 ${i} 块面。落进各孔的机会：<b>${m.join('、')}</b>。`)); };
    const grips = () => { hands.forEach(h => h.remove()); hands = H.loose.map((k, i) => S.handle({ label: L(`Marble ${i + 1}. Press for its odds`, `弹珠 ${i + 1}，按下查看机会`), size: 40, get: () => fair() && board ? where(k) : null, tap: () => about(k) })); };
    function islands() { const p = H.Q.map((_, i) => i), f = i => p[i] === i ? i : f(p[i]); last.keep.forEach(e => { p[f(e.i)] = f(e.j); }); const size = {}; p.forEach((_, i) => { size[f(i)] = (size[f(i)] || 0) + 1; }); const main = Object.keys(size).sort((a, b) => size[b] - size[a])[0]; return new Set(p.map((_, i) => i).filter(i => String(f(i)) !== main)); }
    const marble = (x, p, i) => { pen.dot(x, p, 9, ONE); pen.text(x, String(i + 1), [p[0], p[1] + .5], { color: '#fff', weight: 500, edge: false }); };
    // Where marble k is now: at rest between the holes, on its way, or in its hole.
    function where(k) { const a = board.px(H.faces[k].v); if (!last || !last.corners) return a; const i = loose(k), u = ease(clamp((clock - i * STAGGER) / HOP)), b = board.px(lat.at(last.corners[k])), same = H.loose.slice(0, i).filter(j => last.corners[j] === last.corners[k]).length; return [mix(a[0], b[0] + 21 + same * 19, u), mix(a[1], b[1], u)]; }
    // The board: holes on a triangular lattice. An outer panel already sits exactly on a hole.
    function pegs(x, w, h, hi) {
      const b = board.px; x.save(); x.beginPath(); x.rect(board.left, board.top - 26, w, h); x.clip(); const spare = []; for (let i = -9; i < 10; i++) for (let j = -9; j < 10; j++) if (!holes.has(i + ',' + j)) { const p = b(lat.at(i + ',' + j)); if (p[0] > board.left + 12 && p[0] < w - 12 && p[1] > board.top + 12 && p[1] < h - 12) spare.push(p); } if (spare.length > 2) spare.forEach(p => pen.dot(x, p, 11, null, HAIR, 1)); // one or two alone say nothing
      // Lines to the holes a marble can fall into, thicker where the odds are better.
      H.loose.forEach(k => { const p = b(H.faces[k].v), on = hi.face === k; for (const [key, m] of H.faces[k].mix) { const o = b(lat.at(key)); pen.line(x, p, o, { color: ONE, w: 1 + m * 3.5, alpha: on ? .8 : hi.face >= 0 ? .08 : last ? .14 : .28 }); } if (last) pen.dot(x, p, 2.5, ONE); });
      holes.forEach((name, key) => { const p = b(lat.at(key)); pen.dot(x, p, 11, hi.hole === key ? ONEWASH : '#fff', GREY, 1); pen.text(x, name, [p[0], p[1] + .5], { color: INK, size: 13, edge: false }); });
      H.loose.forEach((k, i) => { const p = where(k); if (hi.face === k) pen.dot(x, p, 13, null, ONE, 1); marble(x, p, i); if (hi.face === k) for (const [key, m] of H.faces[k].mix) { const o = b(lat.at(key)); pen.text(x, pct(m, 0), [o[0], o[1] - 19], { color: ONE, weight: 500 }); } });
      pen.text(x, L('tilt of each panel, and the holes around it', '每块面的倾斜，和周围的孔'), [wide ? board.left : 0, board.top - 14], { align: 'left', color: FAINT }); x.restore();
    }
    // How long the kept links were, roll by roll, against the cap for the average.
    const strip = G.stage(U.area, {
      label: L('How long the kept links were in every roll, with their average and the cap for the average', '每次留下的连线有多长，附平均值和平均值的上限'), fixed: true, height: () => 78,
      draw(x, W, Hh) {
        const few = log[mode].slice(0, shown), a = Math.min(H.cap - .7, ...few) - .05, b = Math.max(H.cap + .9, ...few) + .05, X = l => 6 + (clamp(l, a, b) - a) / (b - a) * (W - 12), floor = Hh - 20, cells = {}; few.forEach(l => { const k = Math.round(X(l) / 5); cells[k] = (cells[k] || 0) + 1; }); const most = Math.max(8, ...Object.values(cells)); x.fillStyle = '#b9b5b0'; Object.entries(cells).forEach(([k, c]) => { const t = c / most * (floor - 18); x.fillRect(k * 5 - 2, floor - t, 4, t); }); pen.line(x, [0, floor], [W, floor], { color: LINE, w: 1 });
        const c = X(H.cap); pen.line(x, [c, 4], [c, floor], { color: ONE, w: 1.5, dash: [4, 3] }); pen.text(x, L('cap for the average ', '平均值的上限 ') + H.cap.toFixed(3), [W - c > 165 ? c + 7 : c - 7, 9], { align: W - c > 165 ? 'left' : 'right', color: ONE }); if (!few.length) { pen.text(x, L('length of the links kept, roll by roll', '每次留下的连线总长'), [0, Hh - 7], { align: 'left', color: FAINT }); return; }
        const m = few.reduce((p, r) => p + r, 0) / few.length, t = L('average ', '平均 ') + m.toFixed(3); pen.line(x, [X(m), 18], [X(m), floor + 5], { color: INK, w: 1.5 }); pen.text(x, t, [clamp(X(m), 46, W - 46), Hh - 6], { color: INK });
      }
    });
    const rows = U.more(L('Marbles against coins, all rolls so far', '弹珠和硬币，到目前为止')), tally = () => { rows.innerHTML = G.table([L('How links are chosen', '怎样选连线'), L('Rolls', '次数'), L('Average length', '平均长度'), L('A town cut off', '有城镇断开')], [['fair', L('Marbles', '弹珠')], ['coins', L('A coin per link', '每条连线一枚硬币')]].map(([k, name]) => { const n = log[k].length; return [name, commas(n), n ? (log[k].reduce((a, b) => a + b, 0) / n).toFixed(3) : '–', n ? `${commas(cut[k])} (${pct(cut[k] / n, 0)})` : '–']; }).concat([[L('Roads S, and the cap 2/√3 × S', '路网 S 和上限 2/√3 × S'), '', `${H.L.toFixed(3)}, ${H.cap.toFixed(3)}`, '']])); };
    G.button(U.bar, L('Roll', '掷一次'), () => roll(), 'q-go'); G.button(U.bar, L('Roll 100', '掷 100 次'), () => roll(100));
    const setMode = k => { mode = k; modes.set(k); last = null; over = null; shown = count(); clock = OVER; lay(); tell(); strip.redraw(); S.quiet(); S.redraw(); }, modes = G.tabs(U.bar, L('How to decide', '怎样决定'), [['fair', L('Marbles', '弹珠')], ['coins', L('Coins', '硬币')]], setMode); modes.set('fair');
    load('five'); return s => { if (s.towns && s.towns !== chosen) load(s.towns); if (s.mode && s.mode !== mode) setMode(s.mode); roll(s.roll || 1); };
  }

  // ---- 7. Filling jars with the least ink ------------------------------------------------------------------------------
  function jars(fig) {
    const SETS = { three: [[0, 0], [1, 0], [0, 1]], four: [[0, 0], [1, 0], [0, 1], [1, 1]], five: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]], six: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [0, 2]] }, U = G.build(fig); let set, P, tip, ink, water, level, trace, plan = null, mark = 0, chosen = 'three', off = [0, 0], span = [1, 1], scale = 1, ox = 0, oy = 0, lastRate = 0, chart, hand;
    const place = p => [ox + (p[0] - off[0]) * scale, oy - (p[1] - off[1]) * scale], back = q => [(q[0] - ox) / scale + off[0], (oy - q[1]) / scale + off[1]];
    const size = (w, h) => { const low = 26, top = small() ? 46 : 58; scale = Math.min((w - 72) / span[0], (h - top - low) / span[1], 300); ox = (w - span[0] * scale) / 2; oy = top + (h - top - low + span[1] * scale) / 2; };
    const all = () => { tell(); chart.redraw(); S.redraw(); }, wipe = () => { plan = null; ink = []; level = new Map([[set[0].join(), 1]]); tip = P[0].slice(); water = 1; mark = 0; trace = [[0, 1]]; lastRate = 0; S.quiet(); all(); };
    const load = k => { chosen = k; sets.set(k); set = SETS[k]; P = set.map(p => C.spot(...p)); const xs = P.map(p => p[0]), ys = P.map(p => p[1]); off = [Math.min(...xs), Math.min(...ys)]; span = [Math.max(...xs) - off[0], Math.max(...ys) - off[1]]; if (S.w) size(S.w, S.h); wipe(); };
    const full = () => set.filter(p => (level.get(p.join()) || 0) > .999).length, floor = () => C.R3 / 2 * (set.length - 1);
    const tell = () => { const n = set.length, f = full(), a = mark.toFixed(2), b = floor().toFixed(2); U.say(!mark ? L(`Drag the pen from the full jar. Fill all ${n} jars with as little ink as you can.`, `从那只满的罐子拖动笔。用尽量少的墨水把 ${n} 只罐子都装满。`) : f === n ? L(`All ${n} jars are full. Ink used: <b>${a}</b>. ${mark < floor() + .004 ? 'Nobody can do it with less.' : `The rule says at least ${b} is needed.`}`, `${n} 只罐子全满了，用了 <b>${a}</b> 的墨。${mark < floor() + .004 ? '谁也不可能用得更少。' : `按规则，至少要 ${b}。`}`) : L(`Ink <b>${a}</b>, water <b>${water.toFixed(2)}</b> of ${n} jars. ${lastRate > 1.13 ? 'This direction pours almost as fast as possible.' : lastRate > .02 ? `Here each unit of ink pours ${lastRate.toFixed(2)}.` : 'Nothing new is being poured here.'}`, `墨 <b>${a}</b>，水 <b>${water.toFixed(2)}</b>，共 ${n} 罐。${lastRate > 1.13 ? '这个方向几乎是最快的。' : lastRate > .02 ? `在这里，每单位墨倒进 ${lastRate.toFixed(2)}。` : '这里倒不进新的水。'}`)); };
    const draw = to => { const d = C.dist(tip, to); if (d < 1e-6) return; const g = C.pour(level, tip, to); lastRate = mix(lastRate, g / d, Math.min(1, d * 14)); ink.push([tip, to, g / d, mark]); mark += d; water += g; tip = to; trace.push([mark, water]); };
    // Going back over old ink costs nothing, so the pen can return to a crossroads and branch off.
    const steer = q => { let to = back(q); const own = P.find(p => C.dist(place(p), q) < 11); if (own) to = own; let best = null; for (const [a, b, , at] of ink) { if (mark - at < 22 / scale) continue; const ab = C.sub(b, a), t = clamp(C.dot(C.sub(to, a), ab) / (C.dot(ab, ab) || 1)), p = C.add(a, C.mul(ab, t)), d = C.dist(p, to) * scale; if (d < 8 && (!best || d < best.d)) best = { d, p }; } if (best) { tip = best.p; lastRate = 0; } else draw(to); };
    const sets = G.tabs(U.top, L('Number of jars', '罐子数目'), Object.keys(COUNT).map(k => [k, L(`${COUNT[k]} jars`, `${COUNT[k]} 只罐子`)]), k => load(k));
    const S = G.stage(U.area, {
      label: L('Jars on a triangular grid, filled by drawing lines with a pen', '三角格点上的罐子，用笔画线来装满'), height: w => small() ? w * .8 : 390, room: 310, resize: size,
      tick(dt) { if (!plan) return false; let left = dt * 1.1; while (left > 0 && plan.length) { const [a, b] = plan[0]; if (!plan[0].on) { tip = a.slice(); plan[0].on = true; } const d = C.dist(tip, b), s = Math.min(d, left, .02); draw(s >= d ? b.slice() : C.add(tip, C.mul(C.sub(b, tip), s / d))); left -= s; if (s >= d) plan.shift(); } if (!plan.length) plan = null; tell(); chart.redraw(); return true; },
      draw(x, w, h) {
        const spots = []; for (let i = -7; i < 10; i++) for (let j = -6; j < 8; j++) { const p = place(C.spot(i, j)); if (p[0] > -scale && p[0] < w + scale && p[1] > -scale && p[1] < h + scale) spots.push([i, j, p]); } for (const [i, j, p] of spots) for (const d of [[1, 0], [0, 1], [-1, 1]]) pen.line(x, p, place(C.spot(i + d[0], j + d[1])), { color: '#ebe9e5', w: 1 });
        // Ink is blue where it pours almost as fast as possible, grey elsewhere.
        for (const [a, b, r] of ink) pen.line(x, place(a), place(b), { color: r > 1.09 ? ONE : r > .6 ? GREY : LINE, w: 2.5 });
        spots.forEach(([i, j, p]) => { const l = level.get(i + ',' + j) || 0, town = set.some(q => q[0] === i && q[1] === j); if (town || l > .004) jar(x, p, l, town); if (town) pen.dot(x, p, 4, INK); }); const q = place(tip); if (hand && hand.hot) pen.dot(x, q, 13, null, ONE, 1); pen.dot(x, q, 7, '#fff', ONE, 2); if (!mark) pen.text(x, L('pen', '笔'), [q[0] + 13, q[1] + 14], { align: 'left', color: ONE, size: 13 });
      }
    });
    // A jar above its grid point. A dashed one is not a town: water in it is wasted.
    function jar(x, p, l, town) { const w = small() ? 11 : 14, h = small() ? 30 : 40, X = p[0], Y = p[1] - 9; x.fillStyle = '#fff'; x.fillRect(X - w, Y - h, w * 2, h); if (l > .004) { x.fillStyle = town ? '#b9d2f0' : ONEWASH; x.fillRect(X - w, Y - h * l, w * 2, h * l); pen.line(x, [X - w, Y - h * l], [X + w, Y - h * l], { color: ONE, w: 1, alpha: town ? 1 : .5 }); } x.save(); x.strokeStyle = town ? SOFT : '#b9b5b0'; x.lineWidth = town ? 1.5 : 1; if (!town) x.setLineDash([3, 3]); x.beginPath(); x.moveTo(X - w, Y - h); x.lineTo(X - w, Y); x.lineTo(X + w, Y); x.lineTo(X + w, Y - h); x.stroke(); x.restore(); }
    const side = U.side(); side.append(el('p', 'q-label', L('Jars of water, against ink used', '倒进几罐水，用掉多少墨')));
    chart = G.stage(side, {
      label: L('Water poured against ink used, with the part no drawing can reach', '倒进的水和用掉的墨，以及怎么画都到不了的部分'), fixed: true, height: () => small() ? 112 : 190,
      draw(x, W, H) {
        const n = set.length, far = Math.max(floor() * 1.4, mark * 1.04), X = a => 16 + a / far * (W - 24), Y = a => H - 20 - (a - 1) / (n - 1) * (H - 30); pen.shape(x, [[X(0), Y(1)], [X(floor()), Y(n)], [X(0), Y(n)]], '#f0eeea'); for (let k = 1; k <= n; k++) { pen.line(x, [X(0), Y(k)], [W, Y(k)], { color: HAIR, w: 1 }); pen.text(x, String(k), [0, Y(k)], { align: 'left', color: FAINT, edge: false }); }
        pen.line(x, [X(0), Y(1)], [X(floor()), Y(n)], { color: GREY, w: 1 }); pen.line(x, [X(floor()), Y(n)], [X(floor()), H - 16], { color: GREY, w: 1, dash: [2, 3] }); pen.text(x, floor().toFixed(3), [X(floor()), H - 7]); pen.text(x, L('impossible', '不可能'), [X(0) + 6, Y(n) + 13], { align: 'left', edge: false });
        x.strokeStyle = ONE; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath(); const skip = Math.ceil(trace.length / 300); trace.forEach(([a, b], i) => { if (i % skip === 0 || i === trace.length - 1) x.lineTo(X(a), Y(b)); }); x.stroke(); pen.dot(x, [X(mark), Y(water)], 4.5, ONE);
      }
    });
    const route = kind => { wipe(); const T = kind === 'roads' ? { P, ...C.smt(P) } : { P, steiner: [], edges: C.mst(P).edges }, go = [], seen = new Set([0]), visit = u => { for (const [a, b] of T.edges) { const o = a === u ? b : b === u ? a : null; if (o === null || seen.has(o)) continue; seen.add(o); go.push([C.at(T, u), C.at(T, o)]); visit(o); } }; visit(0); if (still.matches) { go.forEach(([a, b]) => { tip = a.slice(); for (let k = 1; k <= 40; k++) draw(C.add(a, C.mul(C.sub(b, a), k / 40))); }); all(); } else plan = go; S.redraw(); };
    G.button(U.bar, L('With crossroads', '用路口画'), () => route('roads'), 'q-go'); G.button(U.bar, L('Town to town', '从镇到镇直画'), () => route('links')); G.button(U.bar, L('Clear', '擦掉'), wipe, 'st-plain');
    load('three'); hand = S.handle({ label: L('Pen. Draw with the arrow keys', '笔，用方向键画线'), size: 52, step: 10, get: () => place(tip), set: q => { plan = null; steer(q); tell(); chart.redraw(); } });
    return s => { if (s.towns && s.towns !== chosen) load(s.towns); route(s.way || 'roads'); };
  }

  // ---- wiring -------------------------------------------------------------------------------------------------------
  Object.entries({ 'st-phone': phone, 'st-soap': soap, 'st-hunt': huntFig, 'st-jump': jumpFig, 'st-fold': fold, 'st-dice': dice, 'st-jars': jars }).forEach(([id, make]) => {
    const fig = document.getElementById(id); if (!fig) return; let going;
    fig.start = () => going || (going = window.inTurn(() => make(fig)).then(go => { fig.classList.add('ready'); return go; }).catch(error => { console.error(error); window.figureFailed(fig); })); window.whenNear(fig, fig.start);
  });
  let latest;
  document.addEventListener('click', async event => {
    const link = event.target.closest && event.target.closest('a.act[data-go]'); if (!link) return; const fig = document.getElementById(link.getAttribute('href').slice(1)); if (!fig || !fig.start) return; event.preventDefault(); latest = link; const go = await fig.start();
    // Centre the figure when it fits under the header; otherwise start at its top, where the picture is.
    const show = fig.querySelector('.st-body'), middling = () => show.offsetHeight + 140 < innerHeight, scroll = () => show.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: middling() ? 'center' : 'start' });
    let free = false, tries = 0; const letGo = () => { free = true; }, signs = ['wheel', 'touchstart', 'pointerdown', 'keydown']; signs.forEach(s => addEventListener(s, letGo, { passive: true, once: true }));
    // Figures on the way are drawn as they pass and may change height, so look again until this one is where it should be.
    const settle = () => { const top = show.getBoundingClientRect().top, want = middling() ? (innerHeight - show.offsetHeight) / 2 : 64; if (free || latest !== link || tries++ > 4) { signs.forEach(s => removeEventListener(s, letGo)); return; } if (Math.abs(top - want) > 40) scroll(); setTimeout(settle, 700); };
    scroll(); setTimeout(settle, 900); if (go) go(JSON.parse(link.dataset.go));
  });
})();
