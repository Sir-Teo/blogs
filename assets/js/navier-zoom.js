/* "Walking through the Lean proof of Navier–Stokes blow-up": a pattern that repeats while it shrinks. The map is in
   navier-stokes.js. This is a sketch of the symmetry described in the paper's Appendix C (19 arms, period 0.36 in
   logarithmic time, half a gap of turn per half period), not the computed flow. */
(function () {
  'use strict';
  const { L, GREY, LINE, HAIR, BLUE, INK, clamp, mix, ease, TAU, num, big, r1, button, bar, tabs, range, speaker, picture, path, dot, line, word, start } = window.QuietKit;
  const ARMS = 19, BEAT = .36, MAX = 12, FINE = 20, make = {};

  make['ns-zoom'] = body => {
    const S = { n: 0, follow: 0, mode: 'beat', run: 0 }, out = speaker(), turn = () => S.mode === 'beat' ? S.n * TAU / ARMS : 0;
    const left = n => Math.exp(-BEAT * n), pct = v => v >= .1 ? Math.round(v * 100) + '%' : num(v * 100, 1) + '%', whole = () => Math.abs(S.n - Math.round(S.n)) < .01;
    const tell = () => { const n = S.n, t = left(n), size = pct(Math.sqrt(t)), fast = num(1 / Math.sqrt(t), 1); beats.set(Math.round(n * FINE));
      if (S.mode === 'steady') return out.set(n < .02 ? L('Leray’s idea from 1934: whenever you zoom in, you see the same picture. Move the slider.', '勒雷 1934 年的想法：不管什么时候放大，看到的都是同一幅图。拖一拖滑块。') : L(`${pct(t)} of the time is left, and the pattern is at ${size} of its size. Zoomed in, nothing has changed at all. Flows like this were ruled out in 1996 and 1998.`, `时间还剩 ${pct(t)}，图案缩到了 ${size}。放大来看，什么都没有变。这样的流动在 1996 年和 1998 年被证明不存在。`));
      if (n < .02) return out.set(L('Nineteen arms seen from above, one drawn darker. Play it, or move the slider towards the blow-up.', '从上往下看，十九条旋臂，其中一条画得深一些。按播放，或者把滑块往爆破的方向拖。'));
      const state = L(`${pct(t)} of the time is left. The pattern is at ${size} of its size and ${fast} times as fast. `, `时间还剩 ${pct(t)}。图案缩到了 ${size}，快了 ${fast} 倍。`).replace('快了', '速度是原来的');
      out.set(state + (whole() ? L(`After ${Math.round(n)} full ${Math.round(n) === 1 ? 'beat' : 'beats'}, every arm stands where its neighbor stood. Zoomed in, it is the first picture again.`, `整整 ${Math.round(n)} 拍之后，每条旋臂都站到了邻居的位置。放大来看，又是最初那幅图。`) : Math.abs(n % 1 - .5) < .01 ? L('Halfway through a beat, the arms stand in the gaps.', '半拍的时候，旋臂正好落在空隙里。') : L('Between beats, the picture is different.', '两拍之间，图案是不一样的。'))); };
    const pic = picture(L('A spiral of nineteen arms around a central point, seen from above, with a fainter mirrored spiral below it. It shrinks and turns as the blow-up comes closer.', '从上往下看，十九条旋臂绕着中心点，下方还有一层淡淡的镜像螺旋。离爆破越近，它越小，也转过越多。'), w => {
      const phone = w < 560, h = phone ? 330 : 380, R = h / 2 - 14, cx = phone ? w / 2 : w * .36, cy = h / 2, zoom = mix(Math.sqrt(left(S.n)), 1, S.follow), r = R * zoom, a0 = turn(); let s = dot(cx, cy, R, 'none', HAIR, 1);
      // Where each arm ended at the start. They shrink with the view only when the camera stands still.
      for (let k = 0; k < ARMS; k++) { const a = k * TAU / ARMS; s += line(cx + Math.cos(a) * R, cy + Math.sin(a) * R, cx + Math.cos(a) * (R + 7), cy + Math.sin(a) * (R + 7), GREY); }
      const arm = (k, flip) => { let d = ''; for (let i = 0; i <= 18; i++) { const q = .14 * Math.pow(1 / .14, i / 18), a = k * TAU / ARMS + a0 + 1.15 * Math.log(q); d += `${i ? 'L' : 'M'}${r1(cx + Math.cos(a) * q * r)} ${r1(cy + (flip ? -1 : 1) * Math.sin(a) * q * r)}`; } return d; };
      let below = '', above = ''; for (let k = 0; k < ARMS; k++) { below += arm(k, true); if (k) above += arm(k); } s += path(below, LINE, 1) + path(above, BLUE, 1.25, 'opacity=".6"') + path(arm(0), BLUE, 3) + dot(cx, cy, Math.max(1.5, 5 * zoom), INK);
      if (!phone) { const x = w * .74, W = w - x - 8, y = h / 2 - 40; s += word(L('time left', '剩下的时间'), x, y - 10, '', 'start') + `<rect x="${r1(x)}" y="${y}" width="${r1(W)}" height="6" rx="3" fill="${HAIR}"/><rect x="${r1(x)}" y="${y}" width="${r1(W * left(S.n))}" height="6" rx="3" fill="${BLUE}"/>`; for (let k = 0; k <= 12; k++) s += line(x + W * left(k), y + 10, x + W * left(k), y + 16, GREY); s += word(L('one tick per beat', '每拍一格'), x, y + 34, '', 'start') + word(L('blow-up', '爆破'), x, y + 50, 'k', 'start'); }
      return [h, s];
    });
    const stop = () => { S.run++; play.textContent = L('Play to the blow-up', '播放到爆破'); delete play.dataset.on; };
    // The clock runs evenly, so the beats come faster and faster.
    const run = () => { stop(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) { S.n = MAX; tell(); pic.kick(); return; } const me = S.run, t0 = performance.now(); play.textContent = L('Pause', '暂停'); play.dataset.on = 1; (function tick() { if (me !== S.run) return; const p = clamp((performance.now() - t0) / 7000, 0, 1), n = -Math.log(Math.max(1e-9, 1 - p)) / BEAT; S.n = Math.min(MAX, n); tell(); pic.kick(); if (S.n < MAX) requestAnimationFrame(tick); else stop(); })(); };
    const play = button('', () => play.dataset.on ? stop() : run(), 'q-go'), beats = range(L('Beats', '拍数'), 0, MAX * FINE, v => num(v / FINE, 1), v => { stop(); S.n = v / FINE; tell(); pic.kick(); });
    const view = tabs(L('View', '视角'), [['still', L('Stand still', '原地看')], ['follow', L('Zoom in with it', '跟着放大')]], v => look(v)), look = v => { view.set(v); const from = S.follow; pic.move(500, t => { S.follow = mix(from, v === 'follow' ? 1 : 0, ease(t)); }); };
    const kind = tabs(L('Kind of pattern', '图案的种类'), [['beat', L('Repeats once a beat', '每拍重现一次')], ['steady', L('Never changes (Leray)', '始终不变（勒雷）')]], v => type(v)), type = v => { S.mode = v; kind.set(v); tell(); pic.kick(); };
    body.append(bar(view, kind), pic.host, out.say, out.heard, bar(play, beats)); view.set('still'); kind.set('beat'); stop(); tell();
    return o => { stop(); if (o.mode) type(o.mode); if (o.view) look(o.view); if (o.n !== undefined) { const from = S.n; pic.move(700, t => { S.n = mix(from, o.n, ease(t)); tell(); }); } if (o.play) { if (o.mode === undefined) type('beat'); run(); } };
  };

  start(make);
})();
