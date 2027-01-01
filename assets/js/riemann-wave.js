/* "Walking through the Lean proof of the Riemann Hypothesis": the two small figures. The map is in riemann-hypothesis.js.
   The prime curve is the sieved one from _tools/riemann-hypothesis/build_data.py. The made-up zero is added at its true size. */
(function () {
  'use strict';
  const { L, GREY, LINE, HAIR, BLUE, RED, PALE, WARM, INK, clamp, mix, ease, num, big, r1, el, button, bar, more, range, speaker, picture, handle, line, path, dot, word, block, start } = window.QuietKit;
  const host = document.getElementById('rh-wave'); if (!host) return; const src = host.dataset.src, make = {};
  const pow = k => '10' + [...String(k)].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('');

  // ---- 1. Put one zero off the line -------------------------------------------
  make['rh-wave'] = (body, D) => {
    const P = D.primes, band = P.rhBand, l0 = Math.log(P.ys[0]), l1 = Math.log(P.ys[P.ys.length - 1]), TOP = 64, N = 1500, S = { b: .5, g: 14.13 }, out = speaker(); let G = {};
    const base = u => { const q = clamp((u - l0) / (l1 - l0)) * (P.normG.length - 1), i = Math.min(P.normG.length - 2, Math.floor(q)); return mix(P.normG[i], P.normG[i + 1], q - i); };
    // A zero ρ = β + iγ and its conjugate add −2 Re y^ρ / (ρ(ρ − 1)) to G(y). Here it is divided by √y.
    const size = (b, g) => 2 / (Math.hypot(b, g) * Math.hypot(b - 1, g)), wave = u => { if (S.b <= .5) return 0; const b = S.b, g = S.g, re = b * (b - 1) - g * g, im = g * (2 * b - 1), d = re * re + im * im, c = Math.cos(g * u), s = Math.sin(g * u); return -2 * Math.exp((b - .5) * u) * (c * re + s * im) / d; };
    const curve = () => { const a = []; let out = -1; for (let i = 0; i <= N; i++) { const u = mix(l0, l1, i / N), v = base(u) + wave(u); a.push(v); if (out < 0 && Math.abs(v) > band) out = Math.exp(u); } return { a, out }; };
    const name = () => `${num(S.b)} + ${num(S.g, 1)}i`, round = y => big(+y.toPrecision(2)), tell = m => { grip.now(num(S.b), name());
      if (S.b <= .5) return out.set(L('Every zero is on the line. Real primes up to a million keep the curve inside the band.', '所有零点都在线上。一百万以内的真实素数，让曲线一直待在带子里。'));
      if (m.out > 0) return out.set(L(`One extra zero at ${name()}. The curve leaves the band near y = ${round(m.out)}.`, `多出一个零点 ${name()}。曲线在 y = ${round(m.out)} 附近冲出带子。`));
      const k = Math.ceil(Math.log10(band / size(S.b, S.g)) / (S.b - .5)); out.set(L(`One extra zero at ${name()}. Its wave is still too small to break out here. By about y = ${pow(k)} it is taller than the band. However close to the line, that day always comes.`, `多出一个零点 ${name()}。它的波在这里还不够大，冲不出去。大约到 y = ${pow(k)}，它就比带子还高了。离线再近，也总有这一天。`)); };
    const pic = picture(L('Left: the critical strip, with the known zeros on the line at one half and one orange zero to drag. Right: the centered prime sum, which stays in a narrow band as long as every zero is on the line.', '左边是临界带，已知的零点都在二分之一处的线上，橙色的零点可以拖动。右边是中心化的素数和，只要零点都在线上，它就待在一条窄带里。'), w => {
      const phone = w < 560, h = phone ? 300 : 340, sw = phone ? 92 : 170, t = 20, b = h - 32, X = v => 14 + (sw - 14) * v, Y = g => mix(b, t, g / TOP), l = sw + (phone ? 36 : 62), R = w - 4, U = u => mix(l, R, (u - l0) / (l1 - l0)), mid = (t + b) / 2, LIM = .15, V = v => mid - (b - t) / 2 * clamp(v / LIM, -9, 9); G = { X: x => (x - 14) / (sw - 14), Y: y => (b - y) / (b - t) * TOP };
      let s = block(X(0), t, X(1) - X(0), b - t, '#f7f6f4') + line(X(.5), t, X(.5), b, GREY) + word('0', X(0), b + 16) + word('½', X(.5), b + 16, 'k') + word('1', X(1), b + 16) + word(L('zeros', '零点'), X(.5), 10);
      for (const z of P.zeros) if (z < TOP) s += dot(X(.5), Y(z), 3, BLUE); s += dot(X(1 - S.b), Y(S.g), 4, '#fff', RED, 1.5) + dot(X(S.b), Y(S.g), 8, RED, '#fff', 2); grip.put(X(S.b), Y(S.g));
      const m = curve(); s += block(l, V(band), R - l, V(-band) - V(band), PALE) + line(l, V(0), R, V(0), '#c9d3df') + word('0', l - 6, V(0) + 4, '', 'end') + word(num(band, 3), l - 6, V(band) + 4, '', 'end') + word(num(-band, 3), l - 6, V(-band) + 4, '', 'end');
      for (const k of phone ? [2, 4, 6] : [2, 3, 4, 5, 6]) s += word(big(10 ** k), clamp(U(Math.log(10 ** k)), l + 10, R - (k > 5 ? 26 : 16)), b + 16); s += word('y', R, b + 30, '', 'end') + word(L('primes up to y, minus what’s expected', '不超过 y 的素数，减去预期值'), l, 10, '', 'start');
      // Inside the band in blue, outside in orange
      let d = ['', ''], was = -1; m.a.forEach((v, i) => { const side = Math.abs(v) > band ? 1 : 0, p = `${r1(U(mix(l0, l1, i / N)))} ${r1(V(v))}`; if (side !== was) { if (was >= 0) d[was] += `L${p}`; d[side] += `M${p}`; was = side; } else d[side] += `L${p}`; }); s += `<clipPath id="rh-wave-clip"><rect x="${l}" y="${t}" width="${R - l}" height="${b - t}"/></clipPath><g clip-path="url(#rh-wave-clip)">${path(d[0], BLUE, 1.5)}${path(d[1], RED, 1.5)}</g>`; tell(m); return [h, s];
    });
    const set = (b, g) => { S.b = clamp(Math.round(b * 100) / 100, .5, .95); S.g = clamp(Math.round(g * 10) / 10, 12, 62); pic.kick(); }, to = (b, g) => { const f = { ...S }; pic.move(700, t => { S.b = mix(f.b, b, ease(t)); S.g = mix(f.g, g, ease(t)); if (t === 1) set(b, g); }); };
    const grip = handle(pic, L('The made-up zero', '编出来的零点'), [.5, .95], (x, y) => { const b = G.X(x); set(b < .53 ? .5 : b, G.Y(y)); }, d => set(S.b + d * .01, S.g));
    grip.now(.5, name()); body.append(pic.host, out.say, out.heard, bar(button(L('Push it off the line', '把它推离直线'), () => to(.75, 14.1), 'q-go'), button(L('Back on the line', '放回线上'), () => to(.5, S.g))), more(L('What is drawn', '图里画的是什么'),
      L(`The curve is (G(y) − log 2π)/√y, with G(y) as in the text, from every prime power up to a million. The band is ±(2 + γ − log 4π) = ±${num(band, 4)}. That is the sum of 1/|ρ|² over all the zeros, so as long as they are all on the line the curve can’t leave it, once y is past the first few integers.`, `曲线是 (G(y) − log 2π)/√y，G(y) 见正文，用的是一百万以内的全部素数幂。带子是 ±(2 + γ − log 4π) = ±${num(band, 4)}，它等于所有零点的 1/|ρ|² 之和。所以只要零点都在线上，y 过了最初几个整数以后，曲线就出不去。`),
      L('The orange zero is added to the real ones at its true size, together with its conjugate. The functional equation would also put one at the hollow dot, and that wave fades away. Higher zeros make smaller waves, but the size is fixed while the growth is not.', '橙色的零点连同它的共轭，按真实大小加到真零点上。按照函数方程，空心点的位置也会有一个，那道波会慢慢消失。零点越高，波越小，但大小是固定的，增长却不会停。')));
    return o => { if (o.b !== undefined) to(o.b, o.g || S.g); };
  };

  // ---- 2. How many lifts -------------------------------------------------------
  make['rh-lifts'] = body => {
    const S = { a: 1 / 3 }, out = speaker(), X0 = 12; let G = {}; const at = a => big(+Math.pow(10, X0 * a).toPrecision(2));
    const tell = () => { const a = S.a, top = Math.max(a, 1 - a), even = Math.abs(a - .5) < .004; grip.now(num(a), num(a)); const nums = L(`${at(a)} lifts. Cut short, the chain leaves an error of ${at(1 - a)}. The lifts themselves cost ${at(a)}. `, `${at(a)} 次提升。链条截断留下的误差是 ${at(1 - a)}，提升本身的代价是 ${at(a)}。`);
      out.set(nums + (even ? L('They balance, and the larger one is as small as it gets: the exponent is ½.', '两边持平，较大的那个已经小到极限：指数是 ½。') : L(`The ${a < .5 ? 'error' : 'cost'} wins, so this chain could only rule out zeros to the right of ${num(top)}.`, `${a < .5 ? '误差' : '代价'}更大，所以这条链只能排除 ${num(top)} 右边的零点。`))); };
    const pic = picture(L('Two straight lines cross at one half. The error from stopping the chain falls as the chain gets longer, and the cost of the lifts rises.', '两条直线在二分之一处相交。链条越长，截断的误差越小，提升的代价越大。'), w => {
      const phone = w < 560, h = phone ? 260 : 300, l = 34, r = phone ? 12 : 120, t = 20, b = h - 34, X = a => mix(l, w - r, a), Y = v => mix(b, t, v), a = S.a; G = { l, r, w }; let s = ''; for (const [v, n] of [[0, '0'], [.5, '½'], [1, '1']]) s += line(l, Y(v), w - r, Y(v), HAIR) + word(n, l - 8, Y(v) + 4, v === .5 ? 'k' : '', 'end') + word(n, X(v), b + 17, v === .5 ? 'k' : '');
      s += path(`M${r1(X(0))} ${r1(Y(1))}L${r1(X(.5))} ${r1(Y(.5))}L${r1(X(1))} ${r1(Y(1))}L${r1(X(1))} ${r1(t)}L${r1(X(0))} ${r1(t)}Z`, 'none').replace('fill="none"', `fill="${HAIR}"`) + line(X(0), Y(1), X(1), Y(0), BLUE, 2) + line(X(0), Y(0), X(1), Y(1), RED, 2);
      s += word(L('error left over, x/m', '剩下的误差 x/m'), X(.02), Y(.55), 'one halo', 'start') + word(L('cost of the lifts, m', '提升的代价 m'), X(.98), Y(.55), 'two halo', 'end') + word(L('length of the chain, as a power of x', '链条的长度（x 的几次幂）'), X(.5), h - 2);
      const top = Math.max(a, 1 - a); s += line(X(a), b, X(a), Y(top), GREY) + dot(X(a), Y(1 - a), 4, BLUE) + dot(X(a), Y(a), 4, RED) + dot(X(a), Y(top), 8, a < .5 ? BLUE : RED, '#fff', 2); grip.put(X(a), Y(top)); return [h, s];
    });
    const set = a => { S.a = clamp(a, .05, .95); tell(); pic.kick(); }, grip = handle(pic, L('Length of the chain', '链条的长度'), [.05, .95], x => { const a = (x - G.l) / (G.w - G.l - G.r); set(Math.abs(a - .5) < .012 ? .5 : a); }, d => set(Math.round((S.a + d * .02) * 100) / 100)), to = a => { const f = S.a; pic.move(600, t => { S.a = mix(f, a, ease(t)); tell(); }); };
    body.append(pic.host, out.say, out.heard, bar(button(L('Find the balance', '找到平衡点'), () => to(.5), 'q-go'))); tell(); return o => { if (o.a) to(o.a); };
  };

  let data; start(make, () => data = data || fetch(src).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch(e => { data = null; throw e; }));
})();
