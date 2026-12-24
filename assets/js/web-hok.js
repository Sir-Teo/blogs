/* "Letting ten bots play Honor of Kings": one recorded match and the counts from hundreds more.
   No libraries, no game art. Both languages are written here, so there is no words file. */
(function () {
  'use strict';
  const $ = (s, e = document) => e.querySelector(s), first = document.getElementById('hk-match');
  if (!first) return;
  const zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => zh ? cn : en;
  const base = first.dataset.src.replace(/data\.json.*/, ''), v = (first.dataset.src.match(/\?.*/) || [''])[0];
  const BLUE = '#0155bf', RED = '#b3470f', TEAM = [BLUE, RED], INK = '#1f1f1d', css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const HERO = { 166: '亚瑟', 142: '安琪拉', 169: '后羿', 105: '廉颇', 538: '云缨', 174: '虞姬', 167: '孙悟空', 106: '小乔', 109: '妲己', 152: '王昭君', 123: '吕布', 112: '鲁班七号', 114: '刘禅', 117: '钟无艳', 153: '兰陵王', 129: '典韦', 184: '蔡文姬', 118: '孙膑', 193: '铠', 110: '嬴政', 537: '司空震' };
  const LANE = { 'Clash Lane': L('Clash lane', '对抗路'), Jungle: L('Jungle', '打野'), 'Mid Lane': L('Mid lane', '中路'), 'Farm Lane': L('Farm lane', '发育路'), Roaming: L('Roaming', '游走') }, LANES = Object.keys(LANE);
  const ACT = [L('fighting a hero', '和英雄交战'), L('clearing minions', '清小兵'), L('hunting monsters', '打野怪'), L('hitting a tower', '攻打防御塔'), L('backing off to heal', '后撤回血'), L('answering a call', '响应队友'), L('dodging a skill', '躲技能'), L('walking or waiting', '走位或等待'), L('mid-swing or stunned', '出招或被控'), L('dead', '阵亡')];
  const SIDE = [L('Blue', '蓝方'), L('Red', '红方')], hero = h => zh ? HERO[h.id] || h.name : h.name;
  const THING = { 'Outer tower': '外塔', 'Inner tower': '内塔', 'High ground tower': '高地塔', Crystal: '水晶', Tyrant: '暴君', Overlord: '主宰', 'Dark Tyrant': '暗影暴君', 'Shadow Overlord': '暗影主宰', 'Tempest Dragon': '风暴龙王' }, thing = n => zh ? THING[n] : { Crystal: 'crystal' }[n] || n;
  const pct = (x, d = 0) => (x * 100).toFixed(d) + '%', clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const body = f => $('.hk-body', f), wide = f => Math.max(260, body(f).clientWidth), say = (f, t) => { $('.hk-status', f).textContent = t; };
  const tabs = (key, now, items) => `<div class="tabs" role="group" data-set="${key}">${items.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${String(k) === String(now)}">${t}</button>`).join('')}</div>`;
  const near = (f, fn) => window.whenNear ? window.whenNear(f, fn) : fn(), fail = f => window.figureFailed && window.figureFailed(f);
  const get = (n, kind) => fetch(base + n + v).then(r => { if (!r.ok) throw Error(n); return kind === 'bin' ? r.arrayBuffer() : r.json(); });
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let data; const load = () => data || (data = get('data.json').catch(e => { data = null; throw e; }));

  // the map, drawn from where bots have walked
  let ground; const groundImage = D => {
    if (ground) return ground; const n = D.ground.n, raw = atob(D.ground.bits), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const on = raw.charCodeAt(i >> 3) >> (i & 7) & 1; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = on ? 246 : 222; im.data[i * 4 + 2] -= on ? 4 : 8; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); return ground = c; };
  function fit(c) { const r = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, W = Math.round(w * r), H = Math.round(c.clientHeight * r); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d'); x.setTransform(W / 100, 0, 0, H / 100, 0, 0); return [x, 100 / w]; }

  // ------------------------------------------------------------------ one match
  function match(f, D, M, buf) {
    const B = new Uint8Array(buf), off = [], N = M.heroes.length, T = M.towers.length, SIZE = 7; for (let p = 0; p < B.length;) { off.push(p); p += N * SIZE + T; p += 1 + B[p] * 3; }
    const S = { t: 0, play: false, speed: 12, fog: 'all', pick: -1 }, end = M.t, num = i => i % 5 + 1;
    body(f).innerHTML = `<div class="hk-stage"><div><div class="hk-map"><canvas role="img" aria-label="${L('Map of the match', '比赛地图')}"></canvas></div>
      <p class="hk-key"><span><i style="background:${BLUE}"></i>${SIDE[0]}</span><span><i style="background:${RED}"></i>${SIDE[1]}</span><span>${L('squares: towers · small dots: minions · grey: monsters', '方块：防御塔 · 小点：小兵 · 灰色：野怪')}</span></p></div>
      <div><p class="hk-score"><span class="t0">${SIDE[0]} <b data-s="0"></b></span><span data-clock></span><span class="t1"><b data-s="1"></b> ${SIDE[1]}</span></p><div class="hk-list">${M.heroes.map((h, i) => `<button type="button" class="hk-bot" data-i="${i}" aria-pressed="false"><i style="background:${TEAM[h.team]}">${num(i)}</i><span class="n">${hero(h)}</span><span class="w"></span></button>`).join('')}</div></div></div>
      <div class="hk-gold" style="margin-top:14px"></div><input class="hk-range" type="range" min="0" max="${Math.floor(end)}" step="1" value="0" aria-label="${L('Match time', '比赛时间')}"><div class="hk-ctl" style="margin-top:4px"><button type="button" class="btn" data-play></button>${tabs('fog', S.fog, [['all', L('See everything', '全部可见')], [0, L('What Blue sees', '蓝方视野')], [1, L('What Red sees', '红方视野')]])}${tabs('speed', S.speed, [[4, '4×'], [12, '12×'], [30, '30×']])}</div><p class="hk-feed" aria-live="off"></p>`;
    const canvas = $('canvas', f), range = $('input', f), bots = [...f.querySelectorAll('.hk-bot')], works = bots.map(b => $('.w', b)), go = $('[data-play]', f), feed = $('.hk-feed', f), gold = $('.hk-gold', f);
    if (N === 10 && innerWidth <= 700) { const list = $('.hk-list', f); for (let i = 0; i < 5; i++) { list.append(bots[i], bots[i + 5]); } }
    const events = [...M.kills.map(([t, k, by, who]) => ({ t, team: k, by, who })), ...M.obj.filter(o => THING[o[2]]).map(([t, k, name]) => ({ t, team: k, name }))].sort((a, b) => a.t - b.t);
    const tell = e => `<span class="dim">${clock(e.t)}</span> ` + (e.name ? `<b class="t${e.team}">${SIDE[e.team]}</b>${L(` ${e.name === 'Crystal' ? 'breaks' : 'takes'} ${/tower/.test(e.name) ? 'a' + (/^[OI]/.test(e.name) ? 'n ' : ' ') + e.name.toLowerCase() : 'the ' + thing(e.name)}`, `拿下${thing(e.name)}`)}` : `<b class="t${1 - M.heroes[e.who].team}">${e.by < 0 ? L('Tower or minions', '防御塔或小兵') : hero(M.heroes[e.by])}</b> ${L('defeats', '击败')} <b class="t${M.heroes[e.who].team}">${hero(M.heroes[e.who])}</b>`);
    function drawGold() { const w = wide(f), h = 92, top = Math.max(1500, ...M.trend.map(p => Math.abs(p[1]))) * 1.1, X = t => t / end * w, Y = g => h / 2 - g / top * h / 2; let up = `M0 ${h / 2}`, dn = up; for (const [t, g] of M.trend) { up += `L${X(t).toFixed(1)} ${Y(Math.max(0, g)).toFixed(1)}`; dn += `L${X(t).toFixed(1)} ${Y(Math.min(0, g)).toFixed(1)}`; }
      gold.innerHTML = `<svg viewBox="0 0 ${w} ${h + 16}" role="img" aria-label="${L('Gold lead over the match', '全场经济差')}"><path d="${up}L${w} ${h / 2}Z" fill="${BLUE}" fill-opacity=".75"/><path d="${dn}L${w} ${h / 2}Z" fill="${RED}" fill-opacity=".75"/><line x1="0" x2="${w}" y1="${h / 2}" y2="${h / 2}" stroke="var(--line-2)"/><text x="0" y="11">${L('gold lead: Blue ahead', '经济差：蓝方领先')}</text><text x="0" y="${h - 3}">${L('Red ahead', '红方领先')}</text><text x="${w}" y="11" text-anchor="end">${L('most: ', '最大：')}${Math.max(...M.trend.map(p => Math.abs(p[1]))).toLocaleString()}</text><line data-now y1="0" y2="${h}" stroke="var(--fg)" stroke-width="1.5"/></svg>`; }
    const word = p => (B[p] + 256 * B[p + 1]) / 500 - 5;
    let shown = -1;
    function draw() {
      const k = Math.min(off.length - 1, S.t / M.dt), i = Math.floor(k), a = k - i, p = off[i], q = off[Math.min(off.length - 1, i + 1)], [x, px] = fit(canvas), fog = S.fog === 'all' ? -1 : +S.fog;
      x.imageSmoothingEnabled = true; x.drawImage(groundImage(D), 0, 0, 100, 100);
      const at = h => { const b = p + h * SIZE, c = q + h * SIZE; let X = word(b), Y = word(b + 2); const dx = word(c) - X, dy = word(c + 2) - Y; if (B[b + 4] && B[c + 4] && dx * dx + dy * dy < 25) { X += dx * a; Y += dy * a; } return [X, Y, B[b + 4], B[b + 5]]; };
      const troops = []; for (let j = 0, r = p + N * SIZE + T, n = B[r++]; j < n; j++, r += 3) troops.push([B[r], B[r + 1] / 2.45 - 2, B[r + 2] / 2.45 - 2]);
      if (fog >= 0) { x.save(); x.fillStyle = 'rgba(60,58,50,.42)'; x.beginPath(); x.rect(0, 0, 100, 100); x.fill(); x.globalCompositeOperation = 'source-over'; const clip = new Path2D(), eye = (X, Y, R) => { clip.moveTo(X + R, Y); clip.arc(X, Y, R, 0, 7); };
        for (let h = 0; h < N; h++) if (M.heroes[h].team === fog) { const s = at(h); if (s[2]) eye(s[0], s[1], 12.5); } M.towers.forEach((t, j) => { if (t[2] === fog && B[p + N * SIZE + j]) eye(t[0], t[1], 10); }); for (const [c, X, Y] of troops) if ((c & 15) === fog) eye(X, Y, 8); x.clip(clip); x.drawImage(groundImage(D), 0, 0, 100, 100); x.restore(); }
      M.towers.forEach(([X, Y, team, tier], j) => { const hp = B[p + N * SIZE + j], s = tier ? 1.5 : 2.4; x.globalAlpha = hp ? 1 : .22; x.fillStyle = TEAM[team]; if (tier) x.fillRect(X - s, Y - s, 2 * s, 2 * s); else { x.beginPath(); x.moveTo(X, Y - s * 1.3); x.lineTo(X + s * 1.3, Y); x.lineTo(X, Y + s * 1.3); x.lineTo(X - s * 1.3, Y); x.fill(); } if (hp && hp < 250) { x.fillStyle = '#fff'; x.fillRect(X - 2.2, Y - s - 1.6, 4.4, .9); x.fillStyle = TEAM[team]; x.fillRect(X - 2.2, Y - s - 1.6, 4.4 * hp / 255, .9); } x.globalAlpha = 1; });
      for (const [c, X, Y] of troops) { const kind = c & 15; if (fog >= 0 && kind !== fog && !(c >> 4 + fog & 1)) continue; x.fillStyle = kind < 2 ? TEAM[kind] : '#6b6a62'; x.globalAlpha = kind < 2 ? .75 : .9; x.beginPath(); x.arc(X, Y, kind < 2 ? .55 : kind === 3 ? 1.9 : kind === 4 ? 1.1 : .75, 0, 7); x.fill(); x.globalAlpha = 1; }
      const R = Math.max(1.9, 8.5 * px); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 ${R * 1.25}px Inter, system-ui, sans-serif`;
      for (let h = 0; h < N; h++) { const [X, Y, hp, bits] = at(h), team = M.heroes[h].team; if (!hp || fog >= 0 && team !== fog && !(bits & 16)) continue; x.fillStyle = '#fff'; x.beginPath(); x.arc(X, Y, R + 1.4 * px, 0, 7); x.fill(); x.fillStyle = TEAM[team]; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); if (S.pick === h) { x.strokeStyle = INK; x.lineWidth = 2 * px; x.beginPath(); x.arc(X, Y, R + 3 * px, 0, 7); x.stroke(); } x.fillStyle = '#fff'; x.fillText(num(h), X, Y + .1); x.fillStyle = '#fff'; x.fillRect(X - R, Y - R - 4.4 * px, 2 * R, 2.6 * px); x.fillStyle = INK; x.fillRect(X - R, Y - R - 4.4 * px, 2 * R * hp / 255, 2.6 * px); }
      const n = $('[data-now]', gold); if (n) { const X = S.t / end * wide(f); n.setAttribute('x1', X); n.setAttribute('x2', X); }
      if (i !== shown) { shown = i; for (let h = 0; h < N; h++) { const b = p + h * SIZE, dead = !B[b + 4], t = (dead ? ACT[9] : B[b + 5] & 32 ? L('recalling', '回城中') : ACT[B[b + 5] & 15]); if (works[h].textContent !== t) works[h].textContent = t; bots[h].classList.toggle('dead', dead); }
        const past = events.filter(e => e.t <= S.t + .2), score = [0, 0]; for (const e of past) if (e.who != null) score[1 - M.heroes[e.who].team]++; f.querySelectorAll('[data-s]').forEach(e => { e.textContent = score[e.dataset.s]; }); $('[data-clock]', f).textContent = clock(S.t); feed.innerHTML = past.slice(-2).map(tell).join('<br>'); range.value = Math.floor(S.t); range.setAttribute('aria-valuetext', clock(S.t)); }
    }
    let last = 0, frame = 0, seen = true; const label = () => { go.textContent = S.play ? L('Pause', '暂停') : S.t >= end ? L('Replay', '重播') : L('Play', '播放'); };
    function step(now) { frame = 0; if (!S.play) return; S.t = Math.min(end, S.t + Math.min(100, now - last) / 1000 * S.speed); last = now; draw(); if (S.t >= end) { S.play = false; label(); say(f, L(`${SIDE[M.winner]} wins at ${clock(end)}.`, `${SIDE[M.winner]}在 ${clock(end)} 获胜。`)); } else if (seen && !document.hidden) frame = requestAnimationFrame(step); }
    const run = () => { if (S.play && !frame) { last = performance.now(); frame = requestAnimationFrame(step); } };
    const play = on => { S.play = on; if (on && S.t >= end) S.t = 0; label(); run(); };
    go.addEventListener('click', () => play(!S.play)); range.addEventListener('input', () => { S.t = +range.value; draw(); label(); });
    f.addEventListener('click', e => { const t = e.target.closest('[data-set] [data-k]'), b = e.target.closest('.hk-bot'); if (t) { const set = t.parentNode.dataset.set; S[set] = set === 'speed' ? +t.dataset.k : t.dataset.k; t.parentNode.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === t)); draw(); } if (b) { S.pick = S.pick === +b.dataset.i ? -1 : +b.dataset.i; bots.forEach((o, i) => o.setAttribute('aria-pressed', i === S.pick)); draw(); } });
    new IntersectionObserver(es => { seen = es[0].isIntersecting; run(); }).observe(canvas); document.addEventListener('visibilitychange', run);
    f.jump = o => { if (o.t != null) S.t = o.t; for (const k of ['fog', 'speed']) if (o[k] != null) { S[k] = k === 'speed' ? +o[k] : String(o[k]); f.querySelectorAll(`[data-set=${k}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === String(o[k]))); } if (o.pick != null) { S.pick = o.pick; bots.forEach((b, i) => b.setAttribute('aria-pressed', i === S.pick)); } shown = -1; draw(); play(!still.matches); };
    f.draw = () => { drawGold(); draw(); }; label(); S.t = D.open || 0; f.draw(); f.state = S;
  }

  // ------------------------------------------------------------------ where each role goes, and what it does there
  function where(f, D, buf) {
    const A = new Uint8Array(buf), n = D.traffic.n, S = { role: 1, phase: 0 }, PH = [L('0–4 min', '0–4 分'), L('4–10 min', '4–10 分'), L('10–15 min', '10–15 分'), L('after 15', '15 分后')];
    f.draw = () => {
      const w = D.acts[S.role][S.phase], all = w.reduce((a, b) => a + b, 0), order = [2, 1, 0, 3, 4, 5, 6, 7, 8, 9], top = Math.max(...w) / all;
      body(f).innerHTML = `<div>${tabs('role', S.role, LANES.map((l, i) => [i, LANE[l]]))}</div><div>${tabs('phase', S.phase, PH.map((t, i) => [i, t]))}</div><div class="hk-two" style="margin-top:14px"><div class="hk-map"><canvas role="img" aria-label="${L(`Where the ${LANES[S.role]} bots spend their time`, `${LANE[LANES[S.role]]}机器人出没的地方`)}"></canvas></div>
        <div><p class="hk-h">${L('Share of its time', '时间花在哪里')}</p><dl class="hk-acts">${order.map(k => `<dt>${ACT[k]}</dt><span><span class="bar" style="width:${(w[k] / all / top * 100).toFixed(1)}%"></span></span><dd>${w[k] / all < .005 && w[k] ? '<1%' : pct(w[k] / all)}</dd>`).join('')}</dl></div></div>`;
      const c = $('canvas', f), [x] = fit(c), im = document.createElement('canvas'); im.width = im.height = n; const ix = im.getContext('2d'), o = ix.createImageData(n, n), p = (S.role * 4 + S.phase) * 2 * n * n;
      for (let i = 0; i < n * n; i++) { const b = A[p + i] / 255, r = A[p + n * n + i] / 255, s = Math.min(1, b + r); if (!s) continue; const u = r / (b + r); o.data[i * 4] = 1 + u * 178; o.data[i * 4 + 1] = 85 - u * 14; o.data[i * 4 + 2] = 191 - u * 176; o.data[i * 4 + 3] = 255 * Math.min(1, s * 1.15); }
      ix.putImageData(o, 0, 0); x.drawImage(groundImage(D), 0, 0, 100, 100); x.drawImage(im, 0, 0, 100, 100); x.globalAlpha = .55; x.strokeStyle = INK; x.lineWidth = .4; for (const [X, Y, , tier] of D.towers) x.strokeRect(X - (tier ? 1.2 : 2), Y - (tier ? 1.2 : 2), tier ? 2.4 : 4, tier ? 2.4 : 4); x.globalAlpha = 1;
    };
    f.jump = o => { Object.assign(S, o); f.draw(); }; f.draw();
  }

  // ------------------------------------------------------------------ dodging
  function dodge(f, D) {
    const S = { shot: 0 }, NAME = [L('Angela’s orb', '安琪拉的火球'), L('Cai Yan’s note', '蔡文姬的音符'), L('Hou Yi’s arrow', '后羿的大招'), L('Daji’s wave', '妲己的冲击波')], LV = [[L('Easy', '简单'), '2 4', D.react[0]], [L('Standard', '标准'), '', D.react[1]], [L('Hard', '困难'), '9 4', D.react[2]]];
    f.draw = () => {
      const s = D.dodge[S.shot], w = Math.min(760, wide(f)), h = Math.min(300, w * .62), l = 42, R = s.hit[0].length > 20 ? 118 : 40, X = d => l + (d - 2) / 12 * (w - l - R), Y = y => 12 + (1 - y) * (h - 24), ends = new Map(); s.hit.forEach((r, k) => { const e = r[r.length - 1]; ends.set(e, [...ends.get(e) || [], LV[k][0]]); }); const far = X(2 + (s.hit[0].length - 1) / 2) + 8;
      const names = [...ends].sort((a, b) => b[0] - a[0]).map(([e, n], i) => `<text class="strong" x="${far}" y="${Y(e) + 4}">${n.join(L(', ', '、'))}</text>`).join('');
      const lines = s.hit.map((r, k) => { const d = r.map((y, i) => `${i ? 'L' : 'M'}${X(2 + i / 2).toFixed(1)} ${Y(y).toFixed(1)}`).join(''); return `<path d="${d}" fill="none" stroke="var(--fg)" stroke-width="2" stroke-dasharray="${LV[k][1]}"/>`; }).join('');
      body(f).innerHTML = `${tabs('shot', S.shot, NAME.map((t, i) => [i, t]))}<svg viewBox="0 0 ${w} ${h + 26}" style="max-width:${w}px;margin-top:12px" role="img" aria-label="${L('How often the skill lands, by distance and difficulty', '技能命中率，按距离和难度')}">${[0, .5, 1].map(v => `<line x1="${l}" x2="${w - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l - 8}" y="${Y(v) + 4}" text-anchor="end">${v * 100}%</text>`).join('')}${[2, 4, 6, 8, 10, 12, 14].map(d => `<text x="${X(d)}" y="${h + 6}" text-anchor="middle">${d}</text>`).join('')}<text x="${X(8)}" y="${h + 23}" text-anchor="middle">${L('distance when it is cast', '出手时的距离')}</text>${lines}${names}</svg>`;
      const mid = s.hit.map(r => { const i = r.findIndex(y => y < .5); return i < 0 ? null : 2 + i / 2; }); say(f, mid[1] == null ? L('No level gets out of the way in time.', '哪个难度都来不及躲。') : L(`Standard bots dodge it more often than not from ${mid[1]} units away.`, `标准难度的机器人从 ${mid[1]} 个单位外开始，躲开的次数多于被打中。`));
    };
    f.jump = o => { Object.assign(S, o); f.draw(); }; f.draw();
  }

  // ------------------------------------------------------------------ gold leads
  function lead(f, D) {
    const S = { min: 4 }, last = 16;
    body(f).innerHTML = `<div class="hk-ctl" style="margin-top:0"><label for="hk-min">${L('Minute', '第几分钟')}</label><input id="hk-min" type="range" min="1" max="${last}" step="1" value="${S.min}"><b data-m style="min-width:2em"></b></div><div data-plot style="margin-top:12px"></div><p class="hk-stat" style="margin:10px 0 0"></p>`;
    f.draw = () => {
      const m = S.min, G = D.leads.filter(g => g[1].length >= m).map(g => [g[1][m - 1] * 10, g[0]]), w = wide(f), most = 10000, bw = w < 500 ? 2000 : 1000, X = v => (Math.max(-most, Math.min(most, v)) + most) / (2 * most) * w, bins = new Map();
      for (const [v, win] of G) { const b = Math.max(-most / bw, Math.min(most / bw - 1, Math.floor(v / bw))); if (!bins.has(b)) bins.set(b, [0, 0]); bins.get(b)[win]++; }
      const h = 210, tall = Math.max(...[...bins.values()].map(b => b[0] + b[1])), scale = (h - 26) / Math.max(40, tall);
      let out = ''; for (const [b, [blue, red]] of bins) { const x = X(b * bw) + 1, W = w * bw / (2 * most) - 2; out += `<rect x="${x.toFixed(1)}" y="${(h - blue * scale).toFixed(1)}" width="${W.toFixed(1)}" height="${(blue * scale).toFixed(1)}" fill="${BLUE}"/><rect x="${x.toFixed(1)}" y="${(h - (blue + red) * scale).toFixed(1)}" width="${W.toFixed(1)}" height="${Math.max(0, red * scale - (blue ? 1 : 0)).toFixed(1)}" fill="${RED}"/>`; }
      $('[data-plot]', f).innerHTML = `<svg viewBox="0 0 ${w} ${h + 40}" role="img" aria-label="${L('Matches by gold lead, coloured by winner', '按经济差排列的比赛，颜色表示胜方')}">${out}<line x1="${w / 2}" x2="${w / 2}" y1="0" y2="${h}" stroke="var(--fg)" stroke-dasharray="3 3"/><line x1="0" x2="${w}" y1="${h}" y2="${h}" stroke="var(--line-2)"/>${[-7500, -5000, -2500, 0, 2500, 5000, 7500].filter(v => w > 500 || v % 5000 === 0).map(v => `<text x="${X(v)}" y="${h + 17}" text-anchor="middle">${v ? Math.abs(v).toLocaleString() : L('even', '持平')}</text>`).join('')}<text x="0" y="${h + 35}">← ${L('Red has more gold', '红方经济领先')}</text><text x="${w}" y="${h + 35}" text-anchor="end">${L('Blue has more gold', '蓝方经济领先')} →</text></svg><p class="hk-key"><span><i style="background:${BLUE}"></i>${L('Blue won', '蓝方获胜')}</span><span><i style="background:${RED}"></i>${L('Red won', '红方获胜')}</span></p>`;
      const won = G.filter(([v, w]) => v && (v > 0) === (w === 0)).length, sort = G.map(g => Math.abs(g[0])).sort((a, b) => a - b); $('[data-m]', f).textContent = m;
      $('.hk-stat', f).innerHTML = L(`<b>${pct(won / G.length)}</b> of the ${G.length} matches still running were won by the team ahead on gold. The usual lead is ${sort[sort.length >> 1].toLocaleString()}.`, `还没结束的 ${G.length} 场里，经济领先的一方赢了 <b>${pct(won / G.length)}</b>。这时常见的差距是 ${sort[sort.length >> 1].toLocaleString()}。`);
    };
    $('input', f).addEventListener('input', e => { S.min = +e.target.value; f.draw(); }); f.jump = o => { Object.assign(S, o); $('input', f).value = S.min; f.draw(); }; f.draw();
  }

  // ------------------------------------------------------------------ heroes
  function heroes(f, D) {
    const S = { lane: 'all' };
    f.draw = () => { const list = D.heroes.filter(h => S.lane === 'all' || h.lane === S.lane).sort((a, b) => b.win - a.win), x = v => Math.max(0, Math.min(100, (v - .25) / .5 * 100));
      body(f).innerHTML = `${tabs('lane', S.lane, [['all', L('All', '全部')], ...LANES.map(l => [l, LANE[l]])])}<div class="hk-scroll" tabindex="0" role="region" aria-label="${L('Heroes', '英雄')}"><table><thead><tr><th>${L('Hero', '英雄')}</th><th>${L('won', '胜率')}</th><th><span class="visually-hidden">${L('range', '区间')}</span></th><th class="wide-only">${L('kills / deaths / assists', '击杀 / 阵亡 / 助攻')}</th><th class="wide-only">${L('gold a minute', '每分钟经济')}</th><th class="wide-only">${L('damage a minute', '每分钟伤害')}</th></tr></thead><tbody>${list.map(h => { const e = 1.96 * Math.sqrt(h.win * (1 - h.win) / h.pairs) * h.sd; return `<tr><td>${hero(h)} <small>${LANE[h.lane]}</small></td><td>${pct(h.win)}</td><td style="width:34%"><span class="hk-ci"><i style="left:${x(h.win - e)}%;width:${x(h.win + e) - x(h.win - e)}%"></i><b style="left:${x(h.win)}%"></b></span></td><td class="wide-only">${h.k.toFixed(1)} / ${h.d.toFixed(1)} / ${h.a.toFixed(1)}</td><td class="wide-only">${h.gold}</td><td class="wide-only">${h.dmg.toLocaleString()}</td></tr>`; }).join('')}</tbody></table></div>`; };
    f.jump = o => { Object.assign(S, o); f.draw(); }; f.draw();
  }

  // ------------------------------------------------------------------ wiring
  const KINDS = { 'hk-match': (f, D) => Promise.all([get('match.json'), get('match.bin', 'bin')]).then(([M, b]) => match(f, D, M, b)), 'hk-where': (f, D) => get('traffic.bin', 'bin').then(b => where(f, D, b)), 'hk-dodge': dodge, 'hk-lead': lead, 'hk-heroes': heroes };
  const started = {};
  function start(id) { const f = document.getElementById(id); if (!f) return Promise.reject(Error(id)); return started[id] || (started[id] = load().then(D => KINDS[id](f, D)).then(() => { f.classList.add('ready'); return f; }).catch(e => { delete started[id]; console.error(e); fail(f); })); }
  for (const id in KINDS) { const f = document.getElementById(id); if (!f) continue; near(f, () => start(id));
    if (id !== 'hk-match') f.addEventListener('click', e => { const b = e.target.closest('[data-set] [data-k]'); if (!b) return; const set = b.parentNode.dataset.set, k = b.dataset.k; f.jump({ [set]: /^\d+$/.test(k) ? +k : k }); const again = $(`[data-set="${set}"] [data-k="${k}"]`, f); if (again) again.focus({ preventScroll: true }); }); }
  let was = innerWidth, later; addEventListener('resize', () => { if (innerWidth === was) return; was = innerWidth; clearTimeout(later); later = setTimeout(() => document.querySelectorAll('.hk.ready').forEach(f => f.draw && f.draw()), 150); });
  document.addEventListener('click', e => { const a = e.target.closest('a.act[href^="#hk-"]'); if (!a) return; e.preventDefault(); const id = a.getAttribute('href').slice(1), f = document.getElementById(id); f.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); start(id).then(() => f.jump && f.jump(JSON.parse(a.dataset.go || '{}'))); });
})();
