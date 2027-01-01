/* "Five games on Christmas Day": StatsEye's forecasts, and 3,000 simulated games of each one to look at and ask
   questions of. No libraries. Both languages are written here, so there is no words file. Every number, name and
   list comes from assets/data/nba-christmas, which is written again after late news and again with the results. */
(function () {
  'use strict';
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], slate = document.getElementById('xm-slate');
  if (!slate) return;
  const zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => zh ? cn : en;
  const TEAM = { SAS: ['Spurs', '马刺'], NYK: ['Knicks', '尼克斯'], MIA: ['Heat', '热火'], BOS: ['Celtics', '凯尔特人'], PHI: ['76ers', '76人'], LAL: ['Lakers', '湖人'], OKC: ['Thunder', '雷霆'], MIN: ['Timberwolves', '森林狼'], DEN: ['Nuggets', '掘金'], GSW: ['Warriors', '勇士'] };
  const INK = '#282828', FAINT = '#757270', MID = '#a5a29e', REST = '#d3d0cb', LINE = '#dedcd8', HAIR = '#eeece9', ONE = '#0155bf', TWO = '#c2500a', ONE_PALE = '#cfdff3', TWO_PALE = '#f6dccb';
  const team = t => TEAM[t][zh ? 1 : 0], esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const versus = g => L(`${team(g.away)} at ${team(g.home)}`, `${team(g.away)} @ ${team(g.home)}`);
  const pct = (v, d = 0) => v > 0 && v < .01 && !d ? '<1%' : v < 1 && v >= .995 && !d ? '>99%' : (v * 100).toFixed(d) + '%', other = p => (100 - Math.round(p * 100)) + '%', num = v => v.toLocaleString('en-US');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), noise = i => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };
  const range = (a, b, d = 1) => Array.from({ length: Math.floor((b - a) / d) + 1 }, (_, i) => a + i * d);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = () => matchMedia('(hover: none)').matches, small = () => innerWidth <= 700;
  const S = { game: 0, stat: 'pts' };
  let D; const full = p => D.names[p] ? D.names[p][zh ? 1 : 0] : p, name = p => esc(full(p));
  const last = p => { const n = full(p); return esc(zh ? n.split('·').pop() : n.replace(/ (Jr\.?|Sr\.?|I{2,3}|IV)$/, '').split(' ').slice(1).join(' ') || n); };
  const base = slate.dataset.src.replace(/christmas\.json.*/, ''), body = f => $('.xm-body', f), say = (f, t) => { const s = $('.xm-status', f); if (s) s.textContent = t; };
  const when = t => new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }).format(t * 1000);
  const whole = (p, home) => home ? Math.round(p * 100) : 100 - Math.round(p * 100); // a side's chance as the page writes it
  const COMMA = L(', ', '，'), STOP = L('. ', '。'), result = g => D.results && D.results[g.id];
  const redraw = [];
  function choose(i) { if (i < 0 || !D.games[i]) return; S.game = +i; redraw.forEach(f => f()); }

  // ------------------------------------------------------------------ pieces every figure shares
  const tabs = (what, now, items, label) => `<div class="q-tabs" role="group" aria-label="${label}" data-pick="${what}">${items.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${String(k) === String(now)}">${t}</button>`).join('')}</div>`;
  const select = (f, now, items, label) => `<select class="q-pick" data-f="${f}" aria-label="${label}">${items.map(([v, t]) => `<option value="${v}"${String(v) === String(now) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const pickGame = () => select('game', S.game, D.games.map((g, i) => [i, versus(g)]), L('Which game', '哪一场'));
  const press = (box, k) => $$('[data-k]', box).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === String(k))));
  const more = (title, inside, cls = '') => `<details class="q-more ${cls}"><summary>${title}</summary><div>${inside}</div></details>`;
  const table = (head, rows) => `<table class="q-table">${head ? `<thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const FONT = zh ? '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", Inter, sans-serif' : 'Inter, -apple-system, "Segoe UI", sans-serif';

  // A canvas of flat dots that glide from one arrangement to the next. It draws only while it is on screen and changing.
  function field(host, label, inks) {
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', label); host.prepend(canvas);
    const s = { canvas, host, w: 0, h: 0, n: 0, r: 2, k: 1, hue: [], under() {}, over() {}, onSize() {} }; let seen = false, asked = false, before = 0;
    const frame = t => {
      asked = false; if (!seen || !s.w) return; const d = Math.min(devicePixelRatio || 1, 3), W = Math.round(s.w * d), H = Math.round(s.h * d); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      if (s.k < 1) { s.k = Math.min(1, s.k + (before ? Math.min(60, t - before) : 16) / 520); const k = ease(s.k); for (let i = 0; i < s.n; i++) { s.x[i] = mix(s.fx[i], s.tx[i], k); s.y[i] = mix(s.fy[i], s.ty[i], k); } }
      pen.setTransform(d, 0, 0, d, 0, 0); pen.clearRect(0, 0, s.w, s.h); pen.font = `12px ${FONT}`; pen.lineWidth = 1; s.under(pen, s.w, s.h);
      inks.forEach((ink, c) => { pen.fillStyle = ink; for (let i = 0; i < s.n; i++) if (s.hue[i] === c) { pen.beginPath(); pen.arc(s.x[i], s.y[i], s.r, 0, 6.2832); pen.fill(); } });
      s.over(pen, s.w, s.h); if (s.k < 1) { before = t; s.wake(); } else before = 0;
    };
    s.wake = () => { if (!asked && seen) { asked = true; requestAnimationFrame(frame); } };
    // Where every dot belongs now. New dots start in place; the others glide there unless told to jump.
    s.move = (n, at, jump) => {
      if (n !== s.n || !s.x) { const old = s.x ? [s.x, s.y] : [[], []], had = s.n; for (const k of ['x', 'y', 'fx', 'fy', 'tx', 'ty']) s[k] = new Float32Array(n); s.hue = new Uint8Array(n); s.n = n; for (let i = 0; i < n; i++) { const p = i < had ? [old[0][i], old[1][i]] : at(i); s.x[i] = p[0]; s.y[i] = p[1]; } }
      for (let i = 0; i < n; i++) { const p = at(i); s.fx[i] = s.x[i]; s.fy[i] = s.y[i]; s.tx[i] = p[0]; s.ty[i] = p[1]; }
      if (jump || still || !seen) { s.x.set(s.tx); s.y.set(s.ty); s.k = 1; } else s.k = 0; s.wake();
    };
    s.near = (e, reach) => { const b = host.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = -1, d = reach; for (let i = 0; i < s.n; i++) { const q = Math.hypot(s.tx[i] - x, s.ty[i] - y); if (q < d) { d = q; best = i; } } return best; };
    s.size = () => { const w = host.clientWidth, h = host.clientHeight; if (w && (w !== s.w || h !== s.h)) { s.w = w; s.h = h; s.onSize(); s.wake(); } };
    new ResizeObserver(s.size).observe(host); s.size();
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; before = 0; s.wake(); }, { rootMargin: '60px 0px' }).observe(host);
    return s;
  }
  // Point at a dot to read it, slide a finger sideways across them, tap to keep one. show(i, loud); -1 is none.
  function probe(s, show, order) {
    const h = s.host; let held = -1, down = null; const near = e => s.near(e, e.pointerType === 'mouse' ? 14 : 30);
    h.addEventListener('pointerdown', e => { down = { x: e.clientX, on: false }; });
    h.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { if (moved(e)) { const i = near(e); show(i < 0 ? held : i); } return; } if (down && (down.on || Math.abs(e.clientX - down.x) > 6)) { if (!down.on) { down.on = true; h.setPointerCapture(e.pointerId); } const i = near(e); if (i >= 0) show(held = i); } });
    h.addEventListener('pointerup', e => { if (!down) return; const slid = down.on, i = near(e); down = null; if (!slid) held = i === held ? -1 : i; show(held, true); });
    h.addEventListener('pointercancel', () => { down = null; }); h.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { down = null; show(held); } });
    h.addEventListener('keydown', e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === 'Escape') { held = -1; show(-1, true); } const o = by && order(); if (!o || !o.length) return; e.preventDefault(); const k = o.indexOf(held); show(held = o[k < 0 ? o.length >> 1 : clamp(k + by * (e.shiftKey ? Math.ceil(o.length / 30) : 1), 0, o.length - 1)], true); });
    return i => { held = i; };
  }
  // The dot being read: larger, in ink, with a word beside it.
  function mark(c, s, i, text) {
    if (i < 0 || i >= s.n) return; const r = Math.max(4.5, s.r + 1.5), x = clamp(s.x[i], r, s.w - r), y = s.y[i]; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r + 1.5, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (!text) return;
    const w = c.measureText(text).width, right = x + r + 8 + w < s.w; c.textAlign = right ? 'left' : 'right'; const X = right ? x + r + 7 : x - r - 7, Y = clamp(y - 8, 12, s.h - 30); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeText(text, X, Y); c.fillText(text, X, Y); c.lineWidth = 1;
  }
  // When something cannot be fetched: say so where the picture would be, and offer another try.
  const trouble = (box, again) => { mended(box); const el = document.createElement('div'); el.className = 'xm-lost'; el.innerHTML = `<p>${L('The simulated games didn’t load.', '模拟比赛没有加载出来。')}</p><button type="button" class="q-btn">${L('Try again', '再试一次')}</button>`; box.append(el); box.classList.add('lost'); $('button', el).onclick = e => { e.stopPropagation(); mended(box); again(); }; };
  const mended = box => { const el = $('.xm-lost', box); if (el) el.remove(); box.classList.remove('lost'); };
  // A page that scrolls under a resting mouse also sends pointer events. Those pick nothing.
  const moved = e => e.pointerType === 'mouse' && !!(e.movementX || e.movementY);
  function whenSeen(el, fn) { const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); fn(); } }, { threshold: .3 }); o.observe(el); }

  // ------------------------------------------------------------------ the simulated games
  const STAT = { pts: [L('Points', '得分'), 0], reb: [L('Rebounds', '篮板'), 1], ast: [L('Assists', '助攻'), 2], fg3: [L('Threes', '三分'), 3] };
  const cache = {};
  // Each game is a row of bytes: overtimes, home and away points, then points, rebounds, assists and threes for each kept player, home first.
  async function sims(g) {
    const k = `${g.away}-${g.home}`.toLowerCase();
    if (!cache[k]) cache[k] = fetch(`${base}${k}.bin?v=${D.asof}`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => {
      const a = new Uint8Array(b), ps = [...g.keep[0], ...g.keep[1]], size = 3 + 4 * ps.length;
      return { g, a, ps, size, n: a.length / size, col: p => { const j = ps.indexOf(p); return j < 0 ? -1 : 3 + 4 * j; } };
    }).catch(e => { delete cache[k]; throw e; });
    return cache[k];
  }
  function game(s, i) {
    const o = i * s.size, a = s.a, lines = s.ps.map((p, j) => ({ p, home: j < s.g.keep[0].length, pts: a[o + 3 + 4 * j], reb: a[o + 4 + 4 * j], ast: a[o + 5 + 4 * j], fg3: a[o + 6 + 4 * j] })).filter(v => v.pts || v.reb || v.ast || v.fg3).sort((x, y) => y.pts - x.pts);
    return { ot: a[o], home: a[o + 1], away: a[o + 2], lines };
  }
  const extra = ot => ot ? L(` after ${ot > 1 ? ot + ' overtimes' : 'overtime'}`, `（${ot > 1 ? ot + ' 个' : ''}加时）`) : '';
  const score = (g, r) => `${team(g.away)} ${r.away}${COMMA}${team(g.home)} ${r.home}`;
  const top3 = r => r.lines.slice(0, 3).map(v => { const and = [v.reb >= 10 && L(`${v.reb} rebounds`, `${v.reb} 篮板`), v.ast >= 10 && L(`${v.ast} assists`, `${v.ast} 助攻`)].filter(Boolean); return `${full(v.p)} ${v.pts}${L('', ' 分')}${and.length ? L(` with ${and.join(' and ')}`, ` ${and.join(' ')}`) : ''}`; }).join(COMMA);
  const tale = (g, r) => `${score(g, r)}${extra(r.ot)}${STOP}${top3(r)}${STOP}`.trim();
  const bestOf = g => g.players.filter(p => g.keep.flat().includes(p.id)).sort((a, b) => b.pts * b.play - a.pts * a.play);
  const starsOf = g => [g.away, g.home].flatMap(t => bestOf(g).filter(p => p.t === t).slice(0, 4));

  // ------------------------------------------------------------------ 1. the five games
  const side = (g, m) => m > 0 ? team(g.home) : team(g.away), by = (g, m) => Math.abs(m) < .05 ? L('even', '持平') : L(`${side(g, m)} by ${+Math.abs(m).toFixed(1)}`, `${side(g, m)}赢 ${+Math.abs(m).toFixed(1)} 分`);
  const hero = { view: 'margin', star: null, light: 'all', pick: -1 };
  const LIGHTS = [
    ['close', L('Close ones', '胶着'), L('Decided by 5 or fewer', '分差不超过 5 分'), (s, o) => Math.abs(s.a[o + 1] - s.a[o + 2]) <= 5], ['rout', L('Blowouts', '大胜'), L('Won by 20 or more', '赢 20 分以上'), (s, o) => Math.abs(s.a[o + 1] - s.a[o + 2]) >= 20],
    ['overtime', L('Overtime', '加时'), L('Overtime', '打进加时'), (s, o) => s.a[o] > 0], ['forty', L('A 40-point night', '有人 40 分'), L('Somebody scores 40', '有人得到 40 分'), (s, o) => { for (let i = o + 3; i < o + s.size; i += 4) if (s.a[i] >= 40) return true; return false; }],
    ['triple', L('Triple-double', '三双'), L('A triple-double', '有人拿到三双'), (s, o) => { for (let i = o + 3; i < o + s.size; i += 4) if (s.a[i] >= 10 && s.a[i + 1] >= 10 && s.a[i + 2] >= 10) return true; return false; }]];

  function makeSlate(f) {
    f.dataset.made = 1;
    body(f).innerHTML = `${tabs('game', S.game, D.games.map((g, i) => [i, versus(g)]), L('Which game', '哪一场'))}<div class="xm-head"><p class="a"></p><p class="mid"></p><p class="h"></p></div>
      <div class="xm-plot" tabindex="0" role="application" aria-label="${L('Simulated games. Left and right arrow keys go through them by margin.', '模拟比赛。按左右方向键，可以按分差逐场查看。')}"></div><p class="q-say xm-say"></p>
      <div class="q-bar"><button type="button" class="q-go" data-pull>${L('Show me one game', '看其中一场')}</button>${tabs('light', 'all', [['all', L('All games', '全部')], ...LIGHTS.map(v => [v[0], v[1]])], L('Which simulated games', '看哪些模拟比赛'))}</div>
      ${more(L('Sort the games another way', '换一种排法'), `<div class="q-bar">${tabs('view', 'margin', [['margin', L('By margin', '按分差')], ['total', L('By margin and points', '按分差和总分')], ['star', L('By one player’s points', '按一名球员的得分')]], L('How to arrange the games', '怎么排这些比赛'))}<span data-star hidden></span></div>`)}
      ${more(L('Why this forecast, and what is at stake', '预测的理由，和这场的分量'), '<div class="xm-deep"></div>')}`;
    const s = f.dots = field($('.xm-plot', f), '', [TWO_PALE, ONE_PALE, TWO, ONE]); s.onSize = () => { if (hero.sims) arrange(f, true); }; s.over = (c, W, H) => overSlate(c, W, H, s);
    f.hold = probe(s, (i, loud) => pull(f, i, loud), () => hero.order && hero.order.filter(i => !hero.mask || hero.mask[i]));
    $('[data-pull]', f).addEventListener('click', () => { const from = hero.sims && hero.order.filter(i => !hero.mask || hero.mask[i]); if (!from || !from.length) return; const i = from[Math.floor(Math.random() * from.length)]; f.hold(i); pull(f, i, true); });
    f.addEventListener('change', e => { if (e.target.dataset.f === 'star') { hero.star = e.target.value; arrange(f); } });
  }
  let heroTurn = 0;
  async function drawSlate(f) {
    if (!f.dataset.made) makeSlate(f); const my = ++heroTurn, g = D.games[S.game], r = result(g), stars = starsOf(g); press($('[data-pick="game"]', f), S.game);
    if (hero.g !== g) { hero.g = g; hero.star = (bestOf(g)[0] || {}).id; hero.light = 'all'; hero.sims = null; }
    $('.a', f).innerHTML = `<b class="q-num">${other(g.p)}</b>${L(`${team(g.away)} win`, `${team(g.away)}赢`)}`; $('.h', f).innerHTML = `<b class="q-num">${pct(g.p)}</b>${L(`${team(g.home)} win`, `${team(g.home)}赢`)}`;
    $('.mid', f).innerHTML = (r ? `<b>${L(`Final ${r[1]}–${r[0]}`, `终场 ${r[1]}–${r[0]}`)}</b>` : `<span>${L(`${when(g.tip)} ET`, `美东 ${when(g.tip)}`)}</span>`) + `<span>${L(`expected ${g.score[1]}–${g.score[0]}`, `预计 ${g.score[1]}–${g.score[0]}`)}</span>`;
    $('[data-star]', f).innerHTML = select('star', hero.star, stars.map(p => [p.id, name(p.id)]), L('Which player', '哪位球员'));
    const why = [['teams', L('How the teams have played', '两队的表现')], ['players', L('Who is on the floor', '场上的人')], ['court', L('Home court', '主场')], ['rest', L('Rest', '休息')]].filter(([k]) => Math.abs(g.why[k] || 0) >= .05).map(([k, t]) => [t, `${side(g, g.why[k])} +${Math.abs(g.why[k]).toFixed(1)}`]), m = g.market;
    const stakes = [g.away, g.home].flatMap(t => { const s = (g.stakes || {})[t] || {}, v = s.playoffs || s.title; return v ? [[`${team(t)}${L(s.playoffs ? ' make the playoffs' : ' win the title', s.playoffs ? '打进季后赛' : '夺冠')}`, L(`${pct(v[1])} if they win this, ${pct(v[2])} if they lose`, `赢了 ${pct(v[1])}，输了 ${pct(v[2])}`)]] : []; });
    $('.xm-deep', f).innerHTML = `<p class="q-label">${L('What moves this forecast, in points', '这个预测由什么推动（分）')}</p>${table(null, why)}<p class="q-label">${L('The forecast and the betting line', '预测和盘口')}</p>${table(['', L('forecast', '预测'), L('betting line', '盘口')], [[L('Margin', '分差'), by(g, g.margin), m.spread == null ? '—' : by(g, -m.spread)], [L('Both teams’ points', '两队总分'), L(`${g.total.toFixed(0)}, four times in five ${Math.round(g.t80[0])} to ${Math.round(g.t80[1])}`, `${g.total.toFixed(0)}，五次有四次在 ${Math.round(g.t80[0])} 到 ${Math.round(g.t80[1])}`), m.total == null ? '—' : m.total]])}${stakes.length ? `<p class="q-label">${L('What is at stake', '这场的分量')}</p>${table(null, stakes)}` : ''}<p class="q-label">${L('All five', '五场一起看')}</p>${table(null, D.games.map(q => [`${versus(q)}<br><small>${when(q.tip)}</small>`, `${q.p >= .5 ? team(q.home) : team(q.away)} ${q.p >= .5 ? pct(q.p) : other(q.p)}`, result(q) ? L(`final ${result(q)[1]}–${result(q)[0]}`, `终场 ${result(q)[1]}–${result(q)[0]}`) : `<span class="nw">${q.score[1]}–${q.score[0]}</span>`]))}`;
    f.dots.canvas.setAttribute('aria-label', L(`${versus(g)}: 3,000 simulated games as dots, by who won and by how much. ${team(g.home)} win ${pct(g.p)}.`, `${versus(g)}：3,000 场模拟比赛，一场一个点，按谁赢、赢几分排开。${team(g.home)}获胜的概率是 ${pct(g.p)}。`));
    let s; try { s = await sims(g); } catch (e) { if (my === heroTurn) { idle(f, true); trouble($('.xm-plot', f), () => drawSlate(f)); f.dots.move(0, () => [0, 0]); $('.xm-say', f).textContent = ''; } return; }
    if (my !== heroTurn) return; mended($('.xm-plot', f)); idle(f, false);
    if (hero.sims !== s) { hero.sims = s; hero.order = Array.from({ length: s.n }, (_, i) => i).sort((a, b) => s.a[a * s.size + 1] - s.a[a * s.size + 2] - s.a[b * s.size + 1] + s.a[b * s.size + 2]); }
    arrange(f);
  }
  const idle = (f, off) => $$('.q-bar button', f).forEach(b => { b.disabled = off; });
  // Puts every game in its place: the ones asked for at the foot of each pile, in full colour.
  function arrange(f, jump) {
    const s = hero.sims, d = f.dots, g = hero.g, { w: W, h: H } = d, n = s.n, floor = H - 25, top = result(g) ? 66 : 48, a = s.a, at = new Float32Array(n * 2), lit = (LIGHTS.find(v => v[0] === hero.light) || [])[3]; if (!W) return;
    press($('[data-pick="view"]', f), hero.view); press($('[data-pick="light"]', f), hero.light); $('[data-star]', f).hidden = hero.view !== 'star'; hero.pick = -1; f.hold(-1); hero.out = 0; hero.mask = lit ? new Uint8Array(n) : null; hero.count = 0;
    const margin = i => a[i * s.size + 1] - a[i * s.size + 2]; if (lit) for (let i = 0; i < n; i++) if (lit(s, i * s.size)) { hero.mask[i] = 1; hero.count++; }
    hero.x = null;
    if (hero.view === 'total') {
      let mid = 0; for (let i = 0; i < n; i++) mid += a[i * s.size + 1] + a[i * s.size + 2]; mid /= n; const u = W / 83; hero.x = v => W / 2 + clamp(v, -40, 40) * u; hero.y = v => clamp(floor - 6 - (v - mid + 65) / 130 * (floor - 16), 6, floor - 6); hero.rungs = range(Math.ceil((mid - 60) / 20) * 20, mid + 60, 20).filter(v => v % 40 === 0);
      for (let i = 0; i < n; i++) { at[2 * i] = hero.x(margin(i) + (noise(i) - .5) * .8); at[2 * i + 1] = hero.y(a[i * s.size + 1] + a[i * s.size + 2] + (noise(i + 9000) - .5) * .9); } d.r = W < 560 ? 1.2 : 1.9;
    } else {
      const star = hero.view === 'star', col = star ? s.col(hero.star) : 0, val = new Int16Array(n); let most = 40;
      for (let i = 0; i < n; i++) { const o = i * s.size; if (!star) val[i] = clamp(margin(i), -40, 40); else { val[i] = col < 0 || !(a[o + col] || a[o + col + 1] || a[o + col + 2] || a[o + col + 3]) ? -1 : a[o + col]; if (val[i] < 0) hero.out++; most = Math.max(most, val[i]); } }
      hero.out /= n; const gap = hero.out ? 44 : 0, u = star ? (W - gap) / (most + 2) : W / 83; hero.most = most; hero.x = star ? v => v < 0 ? 18 : gap + (v + .8) * u : v => W / 2 + v * u;
      const size = {}; for (const v of val) size[v] = (size[v] || 0) + 1; const tallest = Math.max(...Object.entries(size).filter(e => !star || +e[0] >= 0).map(e => e[1])), fits = range(1, 5).map(w => Math.min(u * .94 / w, (floor - top) / Math.ceil(tallest / w))), best = Math.max(...fits), wide = 1 + fits.findIndex(v => v >= best * (W < 560 ? .72 : .84)), step = fits[wide - 1]; d.r = Math.max(.75, step * .41);
      // Players sitting out are a pile of their own, as wide as it needs to be.
      const outWide = Math.max(wide, Math.ceil((size[-1] || 0) * step / (floor - top))), outStep = Math.min(step, 36 / outWide), have = {}, put = i => { const v = val[i], away = star && v < 0, q = away ? outWide : wide, z = away ? outStep : step, k = have[v] = (have[v] || 0) + 1; at[2 * i] = hero.x(v) + ((k - 1) % q - (q - 1) / 2) * z; at[2 * i + 1] = floor - 5 - (Math.floor((k - 1) / q) + .5) * z; };
      for (const want of lit ? [1, 0] : [1]) for (const home of star ? [0, 1] : [2]) for (let i = 0; i < n; i++) if ((!lit || hero.mask[i] === want) && (home === 2 || (margin(i) > 0 ? 1 : 0) === home)) put(i);
    }
    d.move(n, i => [at[2 * i], at[2 * i + 1]], jump); for (let i = 0; i < n; i++) d.hue[i] = (margin(i) > 0 ? 1 : 0) + (!lit || hero.mask[i] ? 2 : 0); words(f);
  }
  function overSlate(c, W, H, s) {
    if (!hero.sims || !hero.x) return; const g = hero.g, floor = H - 25, tight = W < 560, r = result(g); c.strokeStyle = LINE; c.beginPath(); c.moveTo(0, floor + .5); c.lineTo(W, floor + .5); c.stroke(); c.fillStyle = FAINT; c.textAlign = 'center';
    const foot = (t, x) => { const w = c.measureText(t).width / 2; c.fillText(t, clamp(x, w, W - w), H - 7); };
    if (hero.view === 'star') { for (let v = 0; v <= hero.most; v += 10) foot(v || L('0 points', '0 分'), hero.x(v) + (v ? 0 : 14)); if (hero.out) foot(L('out', '缺阵'), hero.x(-1)); }
    else for (let v = -40; v <= 40; v += 10) foot(!v ? L('level', '平') : tight ? Math.abs(v) + (Math.abs(v) === 40 ? '+' : '') : L(`by ${Math.abs(v)}${Math.abs(v) === 40 ? '+' : ''}`, `${Math.abs(v)} 分${Math.abs(v) === 40 ? '以上' : ''}`), hero.x(v));
    if (hero.view === 'total') { c.textAlign = 'left'; for (const v of hero.rungs) { const y = Math.round(hero.y(v)) + .5; c.strokeStyle = LINE; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#fff'; const t = L(`${v} points in all`, `两队共 ${v} 分`); c.strokeText(t, 0, y - 5); c.fillText(t, 0, y - 5); c.lineWidth = 1; } }
    // A line and its name, on the outer side, or a shorter name where there is no room.
    const pole = (x, y, left, long, short, dash) => { x = Math.round(x) + .5; c.strokeStyle = c.fillStyle = INK; c.setLineDash(dash ? [3, 3] : []); c.beginPath(); c.moveTo(x, y - 10); c.lineTo(x, floor); c.stroke(); c.setLineDash([]); const room = left ? x - 6 : W - x - 6, t = c.measureText(long).width <= room ? long : short; if (c.measureText(t).width > room) left = !left; c.textAlign = left ? 'right' : 'left'; const X = left ? x - 6 : x + 6, was = c.lineWidth; c.lineWidth = 4; c.strokeStyle = '#fff'; c.strokeText(t, X, y); c.lineWidth = was; c.fillText(t, X, y); };
    if (hero.view === 'margin') {
      const m = g.market.spread, lined = m != null, flip = lined && -m < g.margin; if (lined) pole(hero.x(clamp(-m, -40, 40)), 12, flip, L(`betting line: ${by(g, -m)}`, `盘口：${by(g, -m)}`), L('betting line', '盘口'), true);
      pole(hero.x(clamp(g.margin, -40, 40)), 12, lined && !flip, L(`this forecast: ${by(g, g.margin)}`, `这个预测：${by(g, g.margin)}`), L('this forecast', '这个预测'));
      if (r) { const v = r[0] - r[1], x = hero.x(clamp(v, -40, 40)); c.lineWidth = 2; pole(x, 32, x < W / 2, L(`it ended ${by(g, v)}`, `实际：${by(g, v)}`), L('it ended here', '实际')); c.lineWidth = 1; }
    }
    if (hero.view === 'star') { const p = g.players.find(v => v.id === hero.star); if (p) pole(hero.x(p.pts), 12, false, L(`average ${p.pts.toFixed(1)}`, `平均 ${p.pts.toFixed(1)}`), L('average', '平均')); }
    if (hero.pick >= 0) mark(c, s, hero.pick, score(g, game(hero.sims, hero.pick)));
  }
  function words(f, loud) {
    const g = hero.g, s = hero.sims, l = LIGHTS.find(v => v[0] === hero.light); let t;
    if (l) { const here = pct(hero.count / s.n), all = pct(g.sim[l[0]]); t = L(`${l[2]}: ${num(hero.count)} of these ${num(s.n)} games, or ${here}.`, `${l[2]}：这 ${num(s.n)} 场里有 ${num(hero.count)} 场，占 ${here}。`) + (here === all ? '' : L(` Over all the games simulated, many more than are kept here, it is ${all}.`, `全部模拟远不止这些，合起来是 ${all}。`)); }
    else t = hero.view === 'margin' ? L(`${num(s.n)} simulated games. The ${team(g.away)} win the ones on the left, the ${team(g.home)} the ones on the right.`, `${num(s.n)} 场模拟比赛。左边是${team(g.away)}赢，右边是${team(g.home)}赢。`)
      : hero.view === 'total' ? L('The same games, spread out. Left and right is still the margin. The higher a dot sits, the more points the two teams scored together.', '还是这些比赛，铺开来看。左右仍是分差；点越高，两队加起来得分越多。')
        : L(`The same games, sorted by what ${full(hero.star)} scores: the ${team(g.away)} win the orange ones, at the foot of each pile, and the ${team(g.home)} the blue.`, `还是这些比赛，按${full(hero.star)}的得分排开。每堆下面橙色的是${team(g.away)}赢，上面蓝色的是${team(g.home)}赢。`) + (hero.out > .03 ? L(` He sits out ${pct(hero.out)} of them.`, `其中 ${pct(hero.out)} 他没有出场。`) : '');
    $('.xm-say', f).textContent = hero.told = t; if (loud) say(f, t);
  }
  function pull(f, i, loud) { // read one game
    if (!hero.sims || (i === hero.pick && !loud)) return; hero.pick = i; f.dots.wake(); const t = i < 0 ? hero.told : tale(hero.g, game(hero.sims, i)); $('.xm-say', f).textContent = t; if (loud) say(f, t);
  }

  // ------------------------------------------------------------------ 2. the players: a hundred games each
  // A row is a hundred games of one player, evenly spaced through his 3,000. One line cuts all rows at once.
  const P = { rows: [], at: 30, scale: 60, pin: null, all: false }, LEAST = { pts: 25, reb: 10, ast: 8, fg3: 3 };
  const reach = (n, s) => zh ? `${n} ${{ pts: '分', reb: '个篮板', ast: '次助攻', fg3: '个三分' }[s]}` : `${n} ${{ pts: 'points', reb: 'rebounds', ast: 'assists', fg3: 'threes' }[s]}`;
  function makePlayers(f) {
    f.dataset.made = 1;
    body(f).innerHTML = `<div class="q-bar">${pickGame()}${tabs('stat', S.stat, Object.entries(STAT).map(([a, v]) => [a, v[0]]), L('Statistic', '数据'))}</div>
      <div class="xm-rows"><div class="xm-cut" role="slider" tabindex="0"><b></b><i></i></div></div><p class="q-say xm-say"></p><div class="q-bar"><button type="button" class="q-btn" data-all></button></div>${more(L('Who is out, and who is in doubt', '谁缺阵，谁存疑'), '<div class="xm-outs"></div>')}`;
    const box = $('.xm-rows', f), line = $('.xm-cut', f), d = P.dots = field(box, L('For each player, a hundred of his simulated games as dots, from few to many.', '每名球员一百场模拟比赛，一场一个点，从少到多排开。'), [REST, ONE]); d.under = underPlayers; d.onSize = () => { if (P.rows.length) layPlayers(f, true); };
    // The line follows a mouse button or a finger that moves sideways, wherever it starts on the dots.
    let down = null; const value = e => Math.round((e.clientX - box.getBoundingClientRect().left - P.x0) / P.unit);
    box.addEventListener('pointerdown', e => { const knob = !!e.target.closest('.xm-cut'), name = e.target.closest('button'); down = { x: e.clientX, name: name && name.dataset.p, on: knob || (e.pointerType === 'mouse' && !name) }; if (down.on) { e.preventDefault(); line.focus({ preventScroll: true }); box.setPointerCapture(e.pointerId); if (!knob) cut(f, value(e)); } });
    box.addEventListener('pointermove', e => { if (!down) return; if (!down.on && Math.abs(e.clientX - down.x) > 6) { down.on = true; box.setPointerCapture(e.pointerId); } if (down.on) cut(f, value(e)); });
    box.addEventListener('pointerup', e => { if (!down) return; const w = down; down = null; if (!w.on && !w.name) cut(f, value(e)); if (w.on || !w.name) tellPlayers(f, true); }); box.addEventListener('pointercancel', () => { down = null; });
    line.addEventListener('keydown', e => { const by_ = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 5, PageDown: -5 }[e.key]; if (!by_) return; e.preventDefault(); cut(f, P.at + by_); tellPlayers(f, true); });
    box.addEventListener('click', e => { const b = e.target.closest('button[data-p]'); if (b) { P.pin = P.pin === b.dataset.p ? null : b.dataset.p; tellPlayers(f, true); } });
    $('[data-all]', f).addEventListener('click', () => { P.all = !P.all; f.draw(); });
  }
  let playersTurn = 0;
  async function drawPlayers(f) {
    if (!f.dataset.made) makePlayers(f); const my = ++playersTurn, loud = P.stat && P.stat !== S.stat, g = D.games[S.game], k = STAT[S.stat][1]; $('[data-f="game"]', f).value = S.game; press($('[data-pick="stat"]', f), S.stat);
    const out = t => { const of = o => D.status.filter(s => s[0] === t && (o ? s[2] === 'Out' : s[2] !== 'Out' && s[2] !== 'Available')).map(s => name(s[1])).join(L(', ', '、')) || L('nobody', '无'); return [team(t), of(1), of(0)]; }; $('.xm-outs', f).innerHTML = table(['', L('Out', '缺阵'), L('In doubt', '存疑')], [out(g.away), out(g.home)]);
    let s; try { s = await sims(g); } catch (e) { if (my === playersTurn) { trouble($('.xm-rows', f), f.draw); $('.xm-say', f).textContent = ''; } return; } if (my !== playersTurn) return; mended($('.xm-rows', f));
    const list = g.players.filter(v => s.col(v.id) >= 0).sort((a, b) => b[S.stat] * b.play - a[S.stat] * a.play), few = small() ? 6 : 7;
    if (P.stat !== S.stat) { P.stat = S.stat; P.at = LEAST[S.stat]; } if (P.g !== g) { P.g = g; P.pin = null; }
    $('[data-all]', f).textContent = P.all ? L('Only the main ones', '只看主要球员') : L(`All ${list.length} players`, `全部 ${list.length} 名球员`); $('[data-all]', f).hidden = list.length <= few;
    P.rows = list.slice(0, P.all ? 99 : few).map(v => {
      const col = s.col(v.id), all = new Int16Array(s.n), out = Math.round((1 - v.play) * 100) < 2 ? 0 : Math.round((1 - v.play) * 100); // one miss in a hundred is not worth a gap
      for (let q = 0; q < s.n; q++) { const o = q * s.size + col; all[q] = s.a[o] || s.a[o + 1] || s.a[o + 2] || s.a[o + 3] ? s.a[o + k] : -1; } all.sort();
      const first = all.findIndex(x => x >= 0), plays = first < 0 ? all : all.subarray(first);
      return { v, all, n: s.n, r: v.r[k], mean: v[S.stat], dots: Array.from({ length: 100 }, (_, q) => q < out ? -1 : Math.max(0, plays[Math.floor((q - out + .5) * plays.length / (100 - out))])) };
    });
    // The axis ends where all but a few of the dots do. Those few stand together in a last column, "50+".
    const every = P.rows.flatMap(r => r.dots).sort((a, b) => a - b), most = Math.max(4, every[Math.floor(every.length * .994)] || 0), step = S.stat === 'pts' ? 5 : 1; P.scale = Math.ceil((most + 1) / step) * step; P.edge = every[every.length - 1] >= P.scale;
    layPlayers(f); cut(f, P.at, true); tellPlayers(f, loud);
  }
  function layPlayers(f, jump) {
    const d = P.dots, box = $('.xm-rows', f), W = d.w || box.clientWidth, tight = W < 620; P.top = 46; P.tall = tight ? 58 : 56; box.style.height = P.top + P.rows.length * P.tall + 22 + 'px'; box.classList.toggle('tight', tight);
    P.x0 = tight ? 2 : 176; P.x1 = W - (tight ? 48 : 60); P.unit = (P.x1 - P.x0) / (P.scale + (P.edge ? 2 : 0)); const strip = P.tall - (tight ? 25 : 14), at = v => P.x0 + (v < P.scale ? v + .5 : P.scale + 1.3) * P.unit;
    // Dots as large as the tallest pile allows, in as few columns per number as that takes, so the piles stand tall.
    const most = Math.max(1, ...P.rows.slice(0, 7).map(r => { const n = {}; let top = 1; r.dots.forEach(v => { v = Math.min(v, P.scale); if (v >= 0) top = Math.max(top, n[v] = (n[v] || 0) + 1); }); return top; }));
    const fits = range(1, 14).map(w => Math.min(9, P.unit * .96 / w, strip / Math.ceil(most / w))), wide = 1 + fits.findIndex(v => v >= Math.max(...fits) * .84), size = fits[wide - 1], spots = []; d.r = size * .42;
    P.rows.forEach((r, i) => { const n = {}, floor = P.top + (i + 1) * P.tall - 9; r.y = P.top + i * P.tall; r.dots.forEach(v => { if (v < 0) { spots.push([-20, floor]); return; } v = Math.min(v, P.scale); const c = n[v] = (n[v] || 0) + 1; spots.push([at(v) + ((c - 1) % wide - (wide - 1) / 2) * size, Math.max(r.y + P.tall - 9 - strip, floor - (Math.floor((c - 1) / wide) + .5) * size)]); }); });
    d.size(); d.move(spots.length, i => spots[i], jump); tint();
    $$('button[data-p]', box).forEach(b => b.remove()); box.insertAdjacentHTML('beforeend', P.rows.map(r => `<button type="button" data-p="${r.v.id}" style="top:${r.y}px;height:${P.tall}px" aria-pressed="false"><span>${name(r.v.id)}</span><small>${team(r.v.t)}${r.v.play < .9 ? L(`, ${pct(r.v.play)} to play`, `，出场 ${pct(r.v.play)}`) : ''}</small></button><b class="xm-p" style="top:${r.y}px;height:${P.tall}px"></b>`).join('')); $$('.xm-p', box).slice(0, -P.rows.length).forEach(b => b.remove());
    $$('.xm-p', box).forEach((b, i) => { P.rows[i].b = b; }); $('.xm-cut', f).style.height = P.top + P.rows.length * P.tall - 20 + 'px'; placeCut(f); P.rows.forEach(r => { if (r.p != null) r.b.textContent = pct(r.p); }); if (jump) tellPlayers(f);
  }
  function tint() { const h = P.dots.hue; let i = 0; for (const r of P.rows) for (const v of r.dots) h[i++] = v >= P.at ? 1 : 0; }
  const chance = (r, at) => { let lo = 0, hi = r.n; while (lo < hi) { const m = lo + hi >> 1; if (r.all[m] < at) lo = m + 1; else hi = m; } return (r.n - lo) / r.n; };
  function placeCut(f) { const el = $('.xm-cut', f), x = P.x0 + P.at * P.unit; el.style.transform = `translateX(${x}px)`; $('b', el).textContent = L(`${P.at} or more`, `至少 ${P.at}`); el.classList.toggle('left', x > P.dots.w * .7); }
  function cut(f, at, force) {
    at = clamp(at, 1, P.scale - 1); if (at === P.at && !force) return; P.at = at; placeCut(f); const el = $('.xm-cut', f);
    el.setAttribute('aria-label', L(`At least this many ${STAT[S.stat][0].toLowerCase()}`, `${STAT[S.stat][0]}至少`)); el.setAttribute('aria-valuemin', 1); el.setAttribute('aria-valuemax', P.scale - 1); el.setAttribute('aria-valuenow', at); el.setAttribute('aria-valuetext', L(`${reach(at, S.stat)} or more`, `至少 ${reach(at, S.stat)}`));
    P.rows.forEach(r => { r.p = chance(r, at); r.b.textContent = pct(r.p); }); tint(); P.dots.wake(); tellPlayers(f);
  }
  function tellPlayers(f, loud) {
    const r = P.rows.find(v => v.v.id === P.pin) || P.rows.slice().sort((a, b) => b.p - a.p)[0]; if (!r || r.p == null) return; const who = full(r.v.id), v = r.v; $$('button[data-p]', f).forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.p === P.pin)); b.classList.toggle('told', b.dataset.p === v.id); });
    const t = L(`${who} has ${reach(P.at, S.stat)} or more in ${pct(r.p)} of games.`, `${who}在 ${pct(r.p)} 的比赛里拿到至少 ${reach(P.at, S.stat)}。`);
    const rest = L(`If he plays he averages ${r.mean.toFixed(1)}, and four times in five he has ${r.r[0]} to ${r.r[1]}. He is ${pct(v.play)} to play, ${S.stat === 'pts' ? `${pct(v.top)} to lead this game in scoring, ` : ''}${pct(v.dd)} to have a double-double and ${pct(v.td)} a triple-double.`, `如果出场，他平均 ${r.mean.toFixed(1)}，五次有四次在 ${r.r[0]} 到 ${r.r[1]} 之间。他出场的可能是 ${pct(v.play)}，${S.stat === 'pts' ? `拿下全场最高分的可能是 ${pct(v.top)}，` : ''}两双 ${pct(v.dd)}，三双 ${pct(v.td)}。`);
    $('.xm-say', f).innerHTML = `${esc(t)} <span>${esc(rest)}</span>`; if (loud) say(f, `${t} ${rest}`);
  }
  function underPlayers(c, W, H) {
    if (!P.rows.length) return; const every = { pts: 10, reb: 5, ast: 2, fg3: 1 }[S.stat], floor = P.top + P.rows.length * P.tall; c.textAlign = 'center'; c.fillStyle = FAINT;
    for (let v = 0; v < P.scale; v += every) c.fillText(v, P.x0 + (v + .5) * P.unit, floor + 14); if (P.edge) c.fillText(`${P.scale}+`, P.x0 + (P.scale + 1.3) * P.unit, floor + 14);
    for (const r of P.rows) { const y = r.y + P.tall - 6, x = v => P.x0 + (Math.min(P.scale, v) + .5) * P.unit; c.fillStyle = HAIR; c.fillRect(P.x0, y, P.x1 - P.x0, 1); c.fillStyle = MID; c.fillRect(x(r.r[0]) - P.unit / 2, y - .5, (Math.min(P.scale, r.r[1]) - r.r[0] + 1) * P.unit, 2); c.fillStyle = INK; c.fillRect(x(r.mean) - 1, y - 3, 2, 7); }
  }

  // ------------------------------------------------------------------ 3. ask your own question
  const KIND = { win: L('winner', '胜者'), player: L('a player', '球员'), total: L('total points', '总分'), margin: L('margin', '分差'), ot: L('overtime', '加时') };
  let conds = [];
  function starter(i) { const b = bestOf(D.games[i])[0]; return b ? [{ k: 'win', v: b.t }, { k: 'player', p: b.id, s: 'pts', n: Math.max(10, Math.round(b.pts / 5) * 5) }] : [{ k: 'win', v: D.games[i].home }]; }
  // A few questions to begin with, made from whoever is playing in this game.
  function ideas(g) {
    const b = bestOf(g), one = b[0], two = b.find(p => p.t !== one.t) || b[1], td = b.slice().sort((x, y) => y.td - x.td)[0], n = p => Math.max(10, Math.round(p.pts / 5) * 5), p = (v, s, k) => ({ k: 'player', p: v.id, s, n: k }), close = [L('Close and high-scoring', '胶着又高分'), [{ k: 'margin', d: '<', n: 5 }, { k: 'total', d: '>', n: Math.ceil((g.total + 8) / 5) * 5 }]]; if (!two) return [close];
    return [[L(`${last(one.id)} ${n(one)}+ and a loss`, `${last(one.id)} ${n(one)}+ 却输球`), [p(one, 'pts', n(one)), { k: 'win', v: one.t === g.home ? g.away : g.home }]], [L(`${last(one.id)} and ${last(two.id)} both ${n(two)}+`, `${last(one.id)}和${last(two.id)}都 ${n(two)}+`), [p(one, 'pts', n(two)), p(two, 'pts', n(two))]],
      td.td >= .01 ? [L(`${last(td.id)} triple-double`, `${last(td.id)}三双`), [p(td, 'pts', 10), p(td, 'reb', 10), p(td, 'ast', 10)]] : [L('Overtime', '打进加时'), [{ k: 'ot' }]], close];
  }
  function condition(c, g) {
    if (c.k === 'win') return `<span>${select('v', c.v, [g.away, g.home].map(t => [t, team(t)]), KIND.win)} ${L('win', '赢球')}</span>`;
    if (c.k === 'player') { const ps = [...g.keep[1], ...g.keep[0]], gone = !ps.includes(c.p); return `<span>${select('p', c.p, [...(gone ? [[c.p, L(`${name(c.p)} (not playing)`, `${name(c.p)}（不出场）`)]] : []), ...ps.map(p => [p, name(p)])], KIND.player)} ${L('has', '至少')} ${select('n', c.n, range(1, c.s === 'pts' ? 60 : 25).map(v => [v, L(`${v}+`, v)]), L('at least', '至少'))} ${select('s', c.s, Object.entries(STAT).map(([a, v]) => [a, v[0].toLowerCase()]), L('statistic', '数据'))}</span>`; }
    if (c.k === 'total') return `<span>${L('both teams score', '两队合计')} ${select('d', c.d, [['>', L('more than', '超过')], ['<', L('fewer than', '少于')]], KIND.total)} ${select('n', c.n, range(170, 280, 5).map(v => [v, v]), KIND.total)}</span>`;
    if (c.k === 'margin') return `<span>${L('decided by', '分差')} ${select('d', c.d, [['<', L('at most', '不超过')], ['>', L('at least', '至少')]], KIND.margin)} ${select('n', c.n, range(1, 40).map(v => [v, v]), KIND.margin)}</span>`;
    return `<span>${L('it goes to overtime', '打进加时')}</span>`;
  }
  function test(c, s, o) {
    const a = s.a, h = a[o + 1], w = a[o + 2];
    if (c.k === 'win') return (h > w) === (c.v === s.g.home);
    if (c.k === 'total') return c.d === '>' ? h + w > c.n : h + w < c.n;
    if (c.k === 'margin') return c.d === '<' ? Math.abs(h - w) <= c.n : Math.abs(h - w) >= c.n;
    if (c.k === 'ot') return a[o] > 0;
    const j = s.col(c.p); return j >= 0 && a[o + j + STAT[c.s][1]] >= c.n;
  }
  // The block of games fills from the left, column by column, so the width of the blue part is the chance.
  const B = { n: 0, pick: -1, open: -1, ask: false, guess: null, misses: [] }; // ask: the answer is covered until the reader has guessed
  function makeAsk(f) {
    f.dataset.made = 1; if (!f.next) f.cover = true; // the first question is a guess too
    body(f).innerHTML = `<p class="xm-line">${L('In', '在')} ${pickGame()} ${L('how often does all of this happen?', '这一场，下面这些同时发生的机会有多大？')}</p><div class="xm-conds"></div><div class="xm-add"><span aria-hidden="true">+</span><div class="q-tabs" role="group" aria-label="${L('Add a condition', '加一个条件')}" data-add>${Object.entries(KIND).map(([k, t]) => `<button type="button" data-k="${k}">${t}</button>`).join('')}</div></div>
      <p class="xm-count"><b class="q-num"></b> <span></span></p><div class="xm-block" tabindex="0" role="application" aria-label="${L('The games that fit. Left and right arrow keys go through them.', '符合条件的比赛。按左右方向键逐场查看。')}"></div><p class="q-say xm-say"></p>
      <div class="q-bar"><button type="button" class="q-go" data-riddle>${L('Give me one to guess', '出一题给我猜')}</button><span class="q-label" data-aim></span></div>
      ${more(L('One of these games in full', '其中一场的完整数据'), '<div class="xm-box"></div>')}${more(L('More questions for this game', '这场比赛还可以问'), '<div class="q-tabs xm-ideas"></div>')}`;
    const box = $('.xm-block', f), d = B.dots = field(box, L('3,000 simulated games as dots. The blue ones, on the left, meet every condition.', '3,000 场模拟比赛，一场一个点。左边蓝色的满足全部条件。'), [REST, ONE]); d.onSize = () => { if (B.n) layBlock(f, true); };
    d.over = (c, W, H) => {
      if (!B.n) return; c.fillStyle = FAINT; for (const v of [0, .25, .5, .75, 1]) { c.textAlign = v === 0 ? 'left' : v === 1 ? 'right' : 'center'; c.fillText(v * 100 + '%', v * W, H - 4); }
      if (B.apart != null) { const x = Math.round(B.apart * W) + .5, t = L(`${B.apartText} if unrelated`, `互不相关时 ${B.apartText}`), right = x + 6 + c.measureText(t).width < W; c.strokeStyle = c.fillStyle = INK; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x, 2); c.lineTo(x, H - 18); c.stroke(); c.setLineDash([]); c.textAlign = right ? 'left' : 'right'; c.fillText(t, right ? x + 6 : x - 6, 12); }
      if (B.guess != null) {
        const x = clamp(Math.round(B.guess / 100 * W), 1, W - 1), t = L(`your guess: ${B.guess}%`, `你猜 ${B.guess}%`), right = x + 8 + c.measureText(t).width < W, X = right ? x + 7 : x - 7;
        c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 20); c.lineTo(x, H - 18); c.stroke(); c.textAlign = right ? 'left' : 'right'; c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = '#fff'; c.strokeText(t, X, 36); c.fillStyle = INK; c.fillText(t, X, 36); c.lineWidth = 1;
      }
      if (!B.ask) mark(c, d, B.pick >= 0 ? B.pick : $('.xm-box', f).parentNode.open ? B.open : -1, B.pick >= 0 && score(B.sims.g, game(B.sims, B.pick)));
    };
    $('.xm-box', f).parentNode.addEventListener('toggle', d.wake);
    guessing(f, box, d);
    f.hold = probe(d, (i, loud) => { if (i === B.pick && !loud) return; B.pick = i; d.wake(); if (i >= 0) { box3(f, i, loud); } else $('.xm-say', f).textContent = B.told || ''; }, () => { const on = []; B.seat.forEach((s, i) => { if (B.on[i]) on[s] = i; }); return on; });
    f.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('another' in b.dataset) { const on = range(0, B.n - 1).filter(i => B.on[i]), now = on.indexOf(B.open), i = on[(now + 1 + Math.floor(Math.random() * Math.max(1, on.length - 1))) % on.length]; if (on.length) { B.pick = i; f.hold(i); box3(f, i, true); $('[data-another]', f).focus({ preventScroll: true }); } } else if (b.dataset.idea) { conds = JSON.parse(b.dataset.idea); drawAsk(f); } else if ('riddle' in b.dataset && B.sims) { if (B.ask) { B.ask = false; answer(f); } else { conds = riddle(B.sims); B.ask = true; drawAsk(f); } } });
  }
  // While a question is covered, the block is the answer sheet: point, tap or slide to where the blue part will end.
  // These listeners run before the ones that read single games, and keep the event to themselves.
  function guessing(f, box, d) {
    let down = null; const at = e => clamp(Math.round((e.clientX - box.getBoundingClientRect().left) / (d.w || box.clientWidth || 1) * 100), 0, 100), show = v => { if (v !== B.guess) { B.guess = v; $('.xm-count span', f).textContent = L(`your guess: ${v}%`, `你猜 ${v}%`); d.wake(); } };
    const on = (type, fn) => box.addEventListener(type, e => { if (!B.ask || box.classList.contains('lost')) return; e.stopImmediatePropagation(); fn(e); }, true);
    on('pointerdown', e => { down = { x: e.clientX, on: e.pointerType === 'mouse' }; if (down.on) show(at(e)); });
    on('pointermove', e => {
      if (e.pointerType === 'mouse') { if (down || moved(e)) show(at(e)); return; }
      if (!down || !down.on && Math.abs(e.clientX - down.x) <= 6) return; if (!down.on) { down.on = true; box.setPointerCapture(e.pointerId); } show(at(e));
    });
    on('pointerup', e => { if (!down) return; down = null; show(at(e)); reveal(f); }); on('pointercancel', () => { down = null; }); on('pointerleave', () => {});
    on('keydown', e => {
      const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 10, PageDown: -10 }[e.key];
      if (by) { e.preventDefault(); show(clamp((B.guess ?? 50) + by * (e.shiftKey ? 10 : 1), 0, 100)); say(f, `${B.guess}%`); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (B.guess == null) show(50); reveal(f); }
    });
  }
  const reveal = f => { B.ask = false; answer(f, B.guess); };
  // A question for this game that nobody wrote down: two things at once, neither sure nor hopeless, tried on the games first.
  function riddle(s) {
    const g = s.g, any = a => a[Math.floor(Math.random() * a.length)], ps = starsOf(g).filter(p => p.play > .9), win = t => ({ k: 'win', v: t }), close = { k: 'margin', d: '<', n: 5 };
    const pts = p => ({ k: 'player', p: p.id, s: 'pts', n: Math.max(10, Math.round(p.pts / 5) * 5 + any([-5, 0, 5])) }), few = (p, k) => ({ k: 'player', p: p.id, s: k, n: Math.max(LEAST[k], Math.round(p[k])) }); let q = conds;
    for (let t = 0; t < 60; t++) {
      const a = any(ps), b = any(ps.filter(p => p !== a)), other = a.t === g.home ? g.away : g.home;
      q = any([[pts(a), win(a.t)], [pts(a), win(other)], [pts(a), pts(b)], [pts(a), few(a, 'reb')], [few(a, 'fg3'), win(a.t)], [pts(a), close], [win(a.t), { k: 'margin', d: '>', n: any([10, 15, 20]) }]]);
      let hit = 0; for (let i = 0; i < s.n; i++) if (q.every(c => test(c, s, i * s.size))) hit++; if (hit > s.n * .04 && hit < s.n * .75 && JSON.stringify(q) !== JSON.stringify(conds)) break;
    }
    return q;
  }
  function drawAsk(f) {
    if (!f.dataset.made) makeAsk(f); const g = D.games[S.game]; $('[data-f="game"]', f).value = S.game;
    if (f.dataset.g !== String(S.game)) { conds = f.next || starter(S.game); f.next = null; B.ask = !!f.cover; f.cover = false; f.dataset.g = S.game; $('.xm-ideas', f).innerHTML = ideas(g).map(([t, q]) => `<button type="button" data-idea="${esc(JSON.stringify(q))}">${t}</button>`).join(''); }
    $('.xm-conds', f).innerHTML = conds.map((c, i) => `<div class="xm-cond" data-i="${i}">${i ? `<em>${L('and', '并且')}</em>` : ''}${condition(c, g)}<button type="button" class="drop" aria-label="${L('Remove this condition', '去掉这个条件')}">×</button></div>`).join('') || `<p class="xm-cond">${L('Nothing yet. Add something below.', '还没有条件。在下面加一个。')}</p>`;
    $$('[data-add] button', f).forEach(b => { b.disabled = conds.length >= 5 || (b.dataset.k !== 'player' && b.dataset.k !== 'total' && conds.some(c => c.k === b.dataset.k)); }); answer(f);
  }
  let turn = 0;
  async function answer(f, guessed = null) {
    const g = D.games[S.game], my = ++turn, count = $('.xm-count', f); let s; try { s = await sims(g); } catch (e) { if (my === turn) { trouble($('.xm-block', f), () => answer(f)); $('.xm-say', f).textContent = ''; count.hidden = true; } return; } if (my !== turn) return; mended($('.xm-block', f)); count.hidden = false;
    const n = s.n, one = conds.map(() => 0), fresh = B.n !== n; if (fresh) { B.n = n; B.on = new Uint8Array(n); B.seat = Uint16Array.from(range(0, n - 1).sort((a, b) => noise(a) - noise(b))); } const on = B.on; let both = 0; B.sims = s; B.guess = guessed; $$('.q-more', f).forEach(m => { m.style.visibility = B.ask ? 'hidden' : ''; });
    $('[data-riddle]', f).textContent = B.ask ? L('Just show me', '直接看答案') : guessed == null && !B.misses.length ? L('Give me one to guess', '出一题给我猜') : L('Give me another', '再来一题');
    if (B.ask) {
      on.fill(0); B.apart = null; B.pick = -1; f.hold(-1); layBlock(f, fresh); $('b', count).textContent = '?'; $('span', count).textContent = '';
      $('.xm-say', f).textContent = B.told = L(`How many of these ${num(n)} games? ${touch() ? 'Tap' : 'Click'} where you think the blue part will end.`, `这 ${num(n)} 场里会有多少？你觉得蓝色会到哪里，就点哪里。`); say(f, B.told); return;
    }
    for (let i = 0; i < n; i++) { let ok = conds.length > 0; conds.forEach((c, j) => { if (test(c, s, i * s.size)) one[j]++; else ok = false; }); on[i] = ok ? 1 : 0; if (ok) both++; }
    const p = both / n, apart = one.reduce((x, v) => x * v / n, 1), much = p > 0 && apart > 0 ? p / apart : 1; B.apart = conds.length > 1 && p >= .004 ? apart : null; const luck = Math.sqrt(Math.max(apart * (1 - apart), 1e-6) / n), sure = Math.abs(p - apart) > 2 * luck; // more than counting alone explains
    // Every game keeps its order as far as possible: the ones that fit take the first seats, the rest fill the others.
    range(0, n - 1).sort((a, b) => on[b] - on[a] || B.seat[a] - B.seat[b]).forEach((i, k) => { B.seat[i] = k; }); B.pick = -1; f.hold(-1); layBlock(f, fresh);
    const ap = B.apartText = pct(apart, p < .1 ? 1 : 0), tie = B.apart == null ? '' : much > .93 && much < 1.07 ? L('These things hardly affect each other.', '这几件事几乎互不影响。') : !sure ? L(`If they had nothing to do with one another it would be ${ap}. A gap that small could be luck in ${num(n)} games.`, `如果这几件事毫无关系，会是 ${ap}。只有 ${num(n)} 场，这点差距可能只是运气。`)
      : much > 1 ? L(`These things help each other: if they had nothing to do with one another it would be ${ap}.`, `这几件事会互相促进：如果毫无关系，只有 ${ap}。`) : L(`These things get in each other’s way: if they had nothing to do with one another it would be ${ap}.`, `这几件事会互相妨碍：如果毫无关系，会有 ${ap}。`);
    const big = conds.length ? pct(p, p && p < .1 ? 1 : 0) : '?', of = conds.length ? L(`${num(both)} of ${num(n)} simulated games`, `${num(n)} 场模拟里有 ${num(both)} 场`) : ''; $('b', count).textContent = big; $('span', count).textContent = of;
    let scored = ''; if (guessed != null) {
      const off = guessed - p * 100, far = Math.round(Math.abs(off)); B.misses.push(Math.abs(off)); const mean = Math.round(B.misses.reduce((a, v) => a + v, 0) / B.misses.length);
      scored = (!far ? L(`You said ${guessed}%, and that is right.`, `你猜 ${guessed}%，正好。`) : L(`You said ${guessed}%, which is ${far} ${far === 1 ? 'point' : 'points'} too ${off > 0 ? 'high' : 'low'}.`, `你猜 ${guessed}%，${off > 0 ? '高' : '低'}了 ${far} 个百分点。`));
      if (B.misses.length > 1) $('[data-aim]', f).textContent = L(`${B.misses.length} guesses, ${mean} ${mean === 1 ? 'point' : 'points'} off on average`, `猜了 ${B.misses.length} 次，平均差 ${mean} 个百分点`);
    }
    const absent = [...new Set(conds.filter(c => c.k === 'player' && s.col(c.p) < 0).map(c => full(c.p)))].map(v => L(`${v} is not expected to play, so there are no such games here.`, `${v}预计不出场，所以这里没有这样的比赛。`)).join(' ');
    B.told = !conds.length ? L('Add a condition to ask a question.', '加一个条件，就能提问。') : [absent, !both && !absent ? L(`None of the ${num(n)} games did this. It can still happen, only rarely.`, `${num(n)} 场里一场都没有。不是不可能，只是很少见。`) : '', scored, tie].filter(Boolean).join(L(' ', '')); if (!B.told) B.told = L('Point at a dot to read that game.', '指着一个点，就能看那一场。'); $('.xm-say', f).textContent = B.told; say(f, `${conds.length ? `${big}${COMMA}${of}${STOP}` : ''}${B.told}`);
    box3(f, on.indexOf(1), false, true);
  }
  function layBlock(f, jump) {
    const d = B.dots, W = d.w || $('.xm-block', f).clientWidth, high = W < 560 ? 40 : 30, step = W / Math.ceil(B.n / high), top = 20; $('.xm-block', f).style.height = Math.round(top + high * step + 20) + 'px'; d.size(); d.r = step * .38;
    d.move(B.n, i => { const k = B.seat[i]; return [(Math.floor(k / high) + .5) * step, top + (high - k % high - .5) * step]; }, jump); d.hue.set(B.on);
  }
  function box3(f, i, loud, quiet) { // one game, in a line and in full
    B.open = i; B.dots.wake(); const el = $('.xm-box', f); if (i < 0) { el.innerHTML = `<p class="q-label">${L('There is no such game to show.', '没有这样的比赛可以看。')}</p>`; return; }
    const g = B.sims.g, r = game(B.sims, i), used = new Set(conds.filter(c => c.k === 'player').map(c => c.p)), rows = r.lines.filter((v, k) => k < 8 || used.has(v.p)), t = `${B.on[i] ? '' : L('This one doesn’t fit. ', '这一场不符合。')}${tale(g, r)}`; if (!quiet) $('.xm-say', f).textContent = t;
    el.innerHTML = `<div class="xm-top"><span>${score(g, r)}${extra(r.ot)}</span><button type="button" class="q-btn" data-another>${L('Another', '换一场')}</button></div>${table(['', L('points', '分'), L('reb.', '板'), L('ast.', '助'), L('threes', '三分')], rows.map(v => [`${used.has(v.p) ? `<b>${last(v.p)}</b>` : last(v.p)} <small>${team(v.home ? g.home : g.away)}</small>`, v.pts, v.reb, v.ast, v.fg3]))}`;
    if (loud) say(f, t);
  }

  // ------------------------------------------------------------------ 4. with a player, and without him
  const W4 = { scope: 'all', pick: null };
  function makeWhat(f) {
    f.dataset.made = 1; W4.list = D.games.flatMap(g => (g.what || []).map(v => { const home = v.t === g.home, a = whole(v.inn[0], home), b = whole(v.out[0], home); return { ...v, g, home, a, b, play: (g.players.find(q => q.id === v.id) || { play: 1 }).play }; })).sort((x, y) => Math.abs(y.a - y.b) - Math.abs(x.a - x.b));
    body(f).innerHTML = `<div class="q-bar">${select('scope', 'all', [['all', L('All five games', '五场全部')], ...D.games.map((g, i) => [i, versus(g)])], L('Which players', '看哪些球员'))}<span class="xm-key"><i></i>${L('he plays', '他出场')} <i class="o"></i>${L('he sits out', '他不出场')}</span></div><div class="xm-swings"></div><p class="q-say xm-say"></p>`;
    const box = $('.xm-swings', f), row = e => { const b = e.target.closest('button'); return b && b.dataset.p; };
    box.addEventListener('pointermove', e => { const p = moved(e) && row(e); if (p) tellWhat(f, p); }); box.addEventListener('focusin', e => { const p = row(e); if (p) tellWhat(f, p); }); box.addEventListener('pointerleave', () => tellWhat(f, W4.pick)); box.addEventListener('click', e => { const p = row(e); if (p) { W4.pick = p; tellWhat(f, p, true); } });
    f.addEventListener('change', e => { if (e.target.dataset.f === 'scope') { W4.scope = e.target.value; W4.pick = null; rowsWhat(f, true); } });
    rowsWhat(f); whenSeen(box, () => { f.shown = true; box.classList.add('out'); });
  }
  function drawWhat(f) {
    if (!f.dataset.made) makeWhat(f); if (!f.next4) return; const p = f.next4, v = W4.list.find(q => q.id === p); f.next4 = null;
    if (!v) { $('.xm-say', f).textContent = L(`${full(p)} was not tried on the bench: he is not in this forecast.`, `没有试过让${full(p)}下场：这份预测里没有他。`); return; }
    if (W4.scope !== 'all' && D.games[W4.scope] !== v.g) { W4.scope = 'all'; $('[data-f="scope"]', f).value = 'all'; } W4.pick = p; rowsWhat(f, true);
  }
  function rowsWhat(f, loud) {
    const box = $('.xm-swings', f), all = W4.scope === 'all', list = all ? W4.list.slice(0, small() ? 8 : 10) : W4.list.filter(v => v.g === D.games[W4.scope]), mine = W4.list.find(v => v.id === W4.pick); if (mine && !list.includes(mine)) list[list.length - 1] = mine;
    if (!list.length) { box.innerHTML = ''; $('.xm-say', f).textContent = L('Nobody in this game was tried on the bench.', '这场比赛没有试过让谁下场。'); return; } if (!mine) W4.pick = list[0].id;
    const ends = W4.list.flatMap(v => [v.a, v.b]), lo = Math.min(40, Math.floor((Math.min(...ends) - 1) / 10) * 10), hi = Math.max(60, Math.ceil((Math.max(...ends) + 1) / 10) * 10), X = v => (v - lo) / (hi - lo) * 100;
    box.innerHTML = `<p class="scale" aria-hidden="true"><span></span><span>${range(lo, hi, 10).map(v => `<i class="${v === 50 ? 'half' : (v - 50) % 20 ? 'odd' : ''}" style="left:${X(v)}%">${v}%</i>`).join('')}</span><span></span></p>` + list.map(v => `<button type="button" data-p="${v.id}" aria-pressed="false" aria-label="${esc(L(`${full(v.id)}, ${team(v.t)}: they win ${v.a}% with him, ${v.b}% without him`, `${full(v.id)}，${team(v.t)}：有他时胜率 ${v.a}%，没有他 ${v.b}%`))}"><span><em class="long">${name(v.id)}</em><em class="short">${last(v.id)}</em><small>${team(v.t)}</small></span><span class="track"><u style="left:${X(50)}%"></u><s style="left:${X(Math.min(v.a, v.b))}%;width:${Math.abs(X(v.a) - X(v.b))}%"></s><i style="left:${X(v.a)}%"></i><i class="o" style="--from:${X(v.a)}%;--to:${X(v.b)}%"></i></span><span>${v.a}% → ${v.b}%</span></button>`).join('');
    if (loud && !still) { box.classList.remove('out'); void box.offsetWidth; box.classList.add('out'); } tellWhat(f, W4.pick, loud);
  }
  function tellWhat(f, p, loud) {
    const v = W4.list.find(q => q.id === p); if (!v) return; $$('.xm-swings button', f).forEach(b => { b.classList.toggle('on', b.dataset.p === p); b.setAttribute('aria-pressed', String(b.dataset.p === W4.pick)); }); const { a, b } = v, mates = (v.mates || []).filter(m => m[1] >= .3).slice(0, 3);
    const t = L(`The ${team(v.t)} win ${a}% with ${full(p)} and ${b}% without him.`, `有${full(p)}，${team(v.t)}的胜率是 ${a}%；没有他，是 ${b}%。`) + (v.play < .9 ? L(` He is ${pct(v.play)} to play, so the forecast for the game says ${whole(v.g.p, v.home)}%.`, `他出场的可能是 ${pct(v.play)}，所以这场的预测是 ${whole(v.g.p, v.home)}%。`) : '') + (mates.length ? L(` Without him the most extra points go to ${mates.map(m => `${full(m[0])} (+${m[1]})`).join(', ')}.`, `他不在时，多得分最多的队友：${mates.map(m => `${full(m[0])} +${m[1]}`).join('，')}。`) : '');
    $('.xm-say', f).textContent = t; if (loud) say(f, t);
  }

  // ------------------------------------------------------------------ 5. the whole day
  const A = { day: 0, view: 'fav', pick: -1, want: null }, who5 = (k, i) => D.games[i].keep.flat()[k];
  function drawDay(f) {
    if (f.dataset.made) return; f.dataset.made = 1; const N = D.day.sims.length;
    body(f).innerHTML = `<div class="xm-day"></div><p class="q-say xm-say"></p><div class="xm-piles" tabindex="0" role="application" aria-label="${L('Simulated days. Left and right arrow keys go through them.', '模拟的日子。按左右方向键逐天查看。')}"></div>
      <div class="q-bar"><button type="button" class="q-go" data-day>${L('Play another day', '再打一天')}</button>${tabs('pile', 'fav', [['fav', L('Favourites that won', '赢球的热门')], ['high', L('Best score of the day', '全天最高分')]], L('How to pile the days', '怎么堆这些日子'))}</div>
      ${more(L('The chances over all the days', '所有模拟合起来的概率'), `${table(null, [[L('All five favourites win', '五个热门全赢'), pct(D.day.fav[5])], [L('Favourites that win, on average', '平均赢几个热门'), D.day.expect.toFixed(1)], [L('At least one overtime', '至少一场加时'), pct(D.day.overtime)], [L('At least one triple-double', '至少一个三双'), pct(D.day.triple)], [L('Somebody scores 40', '有人得到 40 分'), pct(D.day.forty)], [L('30-point games, on average', '平均几个 30 分'), D.day.thirty.toFixed(1)], [L('Best score, four days in five', '全天最高分，五天里有四天'), L(`${D.day.high[0]} to ${D.day.high[2]}`, `${D.day.high[0]} 到 ${D.day.high[2]}`)]])}<p class="q-label">${L('Top scorer of the whole day', '全天得分王')}</p>${table(null, D.day.top.map(([p, v]) => [name(p), pct(v)]))}`)}`;
    A.days = D.day.sims.map(s => { const pts = s.map(v => v[4]), high = Math.max(...pts); return { s, right: s.filter((v, i) => (v[0] > v[1]) === (D.games[i].p > .5)).length, best: pts.indexOf(high), high }; });
    const d = A.dots = field($('.xm-piles', f), L(`${N} simulated Christmas Days, one dot each.`, `${N} 个模拟的圣诞节，一天一个点。`), [REST]); d.onSize = () => layDays(true); d.under = underDays; d.over = c => mark(c, d, A.pick >= 0 ? A.pick : A.day);
    const hold = probe(d, (i, loud) => { if (i === A.pick && !loud) return; A.pick = i; if (i >= 0 && loud) A.day = i; d.wake(); showDay(f, i < 0 ? A.day : i, loud); }, () => range(0, N - 1).sort((a, b) => d.tx[a] - d.tx[b] || d.ty[b] - d.ty[a]));
    f.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('day' in b.dataset) { A.day = (A.day + 1) % N; A.pick = -1; hold(-1); d.wake(); showDay(f, A.day, true); } if (b.closest('[data-pick="pile"]')) { A.view = b.dataset.k; press($('[data-pick="pile"]', f), A.view); layDays(); if (A.view === 'high' && !A.want) expect5(); say(f, b.textContent); } });
    layDays(true); showDay(f, 0);
  }
  // How the best score of the day should spread: the i-th simulated game of each matchup makes the i-th day.
  async function expect5() {
    A.want = {}; let best; try { for (const g of D.games) { const s = await sims(g); await window.inTurn(() => { best = best || new Uint8Array(s.n); for (let i = 0; i < Math.min(s.n, best.length); i++) for (let o = i * s.size + 3, end = (i + 1) * s.size; o < end; o += 4) if (s.a[o] > best[i]) best[i] = s.a[o]; }); } } catch (e) { A.want = null; return; }
    for (const v of best) { const k = Math.floor(v / 5) * 5; A.want[k] = (A.want[k] || 0) + 1 / best.length; } A.dots.wake();
  }
  const five = d => Math.floor(d.high / 5) * 5;
  function layDays(jump) {
    const d = A.dots, { w: W, h: H } = d; if (!W || !A.days) return; const fav = A.view === 'fav', of = fav ? x => x.right : five, seen = A.days.map(of), keys = A.keys = fav ? range(0, 5) : range(Math.min(...seen), Math.max(...seen), 5), wide = W / keys.length, n = {}; for (const v of seen) n[v] = (n[v] || 0) + 1; const most = Math.max(...Object.values(n)), floor = H - 44; let s = 16, per = 1;
    for (; s > 3; s -= .25) { per = Math.max(1, Math.min(10, Math.floor(wide * .8 / s))); if (per * s <= wide * .9 && Math.ceil(most / per) * s <= floor - 6) break; }
    const have = {}; d.r = s * .4; d.move(A.days.length, i => { const v = seen[i]; if (i === 0) for (const k in have) delete have[k]; const c = have[v] = (have[v] || 0) + 1; return [(keys.indexOf(v) + .5) * wide + ((c - 1) % per - (per - 1) / 2) * s, floor - 5 - (Math.floor((c - 1) / per) + .5) * s]; }, jump); A.top = k => floor - 12 - Math.ceil((n[k] || 0) / per) * s;
  }
  function underDays(c, W, H) {
    if (!A.keys) return; const fav = A.view === 'fav', wide = W / A.keys.length, floor = H - 44, tight = wide < 56, r = D.games.map(result), real = fav && r.every(Boolean) ? r.filter((v, i) => (v[0] > v[1]) === (D.games[i].p > .5)).length : -1; c.strokeStyle = LINE; c.beginPath(); c.moveTo(0, floor + .5); c.lineTo(W, floor + .5); c.stroke(); c.textAlign = 'center';
    A.keys.forEach((k, i) => { const x = (i + .5) * wide, p = fav ? D.day.fav[k] : A.want && A.want[k]; c.fillStyle = INK; c.fillText(fav ? L(`${k} of 5`, `${k} 个`) : tight ? `${k}+` : L(`${k} to ${k + 4}`, `${k}–${k + 4}`), x, floor + 17); if (p != null) { c.fillStyle = FAINT; c.fillText(pct(p), x, floor + 34); } if (k === real) { c.fillStyle = INK; c.fillText(L('the real day', '真实的这天'), x, Math.max(12, A.top(k))); } });
  }
  function showDay(f, i, loud) {
    const d = A.days[i]; if (!d) return; $('.xm-day', f).innerHTML = D.games.map((g, k) => { const [h, a, ot, top, pts] = d.s[k], r = result(g), row = (t, v, w) => `<span class="${w ? 'won' : ''}">${team(t)} <b>${v}</b></span>`; return `<p>${row(g.away, a, a > h)}${row(g.home, h, h > a)}<small>${last(who5(top, k))} ${pts}${L('', ' 分')}${ot ? L(', overtime', '，加时') : ''}${r ? `${COMMA}<i class="nw">${L(`really ${r[1]}–${r[0]}`, `实际 ${r[1]}–${r[0]}`)}</i>` : ''}</small></p>`; }).join('');
    const t = L(`Day ${i + 1} of ${A.days.length}: ${d.right} of the 5 favourites won, and ${full(who5(d.s[d.best][3], d.best))} had the best score, ${d.high}.`, `${A.days.length} 天里的第 ${i + 1} 天：5 个热门赢了 ${d.right} 个，得分最高的是${full(who5(d.s[d.best][3], d.best))}，${d.high} 分。`); $('.xm-say', f).textContent = t; if (loud) say(f, t);
  }

  // ------------------------------------------------------------------ 6 and 7. two opinions, one against the other
  // A square of chances: what one side says across, what the other says up, and a line where they agree.
  function chart(host, xName, above, below, label) {
    const W = Math.max(260, host.clientWidth), H = Math.round(clamp(W * .92, 280, 420)), l = 38, X = p => l + p * (W - l - 8), Y = p => H - 40 - p * (H - 52);
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="${label}">${[0, .25, .5, .75, 1].map(v => `<line class="grid" x1="${X(0)}" x2="${X(1)}" y1="${Y(v)}" y2="${Y(v)}"/><text x="0" y="${Y(v) + 4}">${v * 100}%</text><text x="${X(v)}" y="${Y(0) + 18}" text-anchor="${v === 1 ? 'end' : v ? 'middle' : 'start'}">${v * 100}%</text>`).join('')}<line class="same" x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}"/><text x="${X(.015)}" y="${Y(.94)}">${above}</text><text x="${X(1)}" y="${Y(.04)}" text-anchor="end">${below}</text><text x="${X(1)}" y="${H - 4}" text-anchor="end">${xName}</text><g class="dots"></g></svg>`;
    return { W, X, Y, g: $('.dots', host), near: (e, pts, reach_) => { const r = host.getBoundingClientRect(); let best = -1, d = reach_; pts.forEach((v, i) => { const q = Math.hypot(X(v[0]) - e.clientX + r.left, Y(v[1]) - e.clientY + r.top); if (q < d) { d = q; best = i; } }); return best; } };
  }
  const seasonName = y => `${y - 1}–${y.slice(2)}`;
  function drawRecord(f) {
    const years = Object.keys(D.record.seasons).sort(), now = years[years.length - 1]; f.year = f.year || now;
    if (!f.dataset.made) {
      f.dataset.made = 1; const j = D.record.joint, rows = [['home', L('Home team wins', '主队赢'), 1], ['close', L('Decided by 5 or fewer', '分差不超过 5'), 1], ['rout', L('Won by 20 or more', '赢 20 分以上'), 1], ['overtime', L('Overtime', '加时'), 1], ['leader', L('Its pick leads the scoring', '它选的人得分最高'), 1], ['thirty', L('30-point games, per game', '每场 30 分人次'), 0], ['forty', L('40-point games, per game', '每场 40 分人次'), 0], ['double', L('Double-doubles, per game', '每场两双'), 0], ['triple', L('Triple-doubles, per game', '每场三双'), 0]].filter(([k]) => j[k]).map(([k, t, p]) => [t, ...j[k].map(v => p ? pct(v, 1) : v.toFixed(2))]);
      const seasons = years.map(y => { const s = D.record.seasons[y]; return [seasonName(y) + (y === now ? L(' so far', ' 至今') : ''), num(s.games), pct(s.right / s.games, 1), pct(s.line_right / s.games, 1), s.margin_mae.toFixed(1), s.line_margin_mae.toFixed(1)]; });
      body(f).innerHTML = `${tabs('year', f.year, years.map(y => [y, seasonName(y)]), L('Season', '赛季'))}<div class="xm-cal"></div><p class="q-say xm-say"></p>${more(L('Against the closing betting line, season by season', '逐个赛季，对比临场盘口'), `<div class="xm-scroll" tabindex="0">${table([L('Season', '赛季'), L('Games', '场次'), L('Winners right', '猜中胜负'), L('the line', '盘口'), L('Points off the margin', '分差误差'), L('the line', '盘口')], seasons)}</div>`)}${more(L(`What the simulated games promised, over ${num(j.games)} real ones`, `模拟说的，和 ${num(j.games)} 场真实比赛`), table(['', L('it said', '它说的'), L('it happened', '实际发生')], rows))}`;
      f.addEventListener('click', e => { const b = e.target.closest('[data-pick="year"] [data-k]'); if (b) { f.year = b.dataset.k; press($('[data-pick="year"]', f), f.year); f.plot(true); } });
      const host = $('.xm-cal', f), on = (i, loud) => { const s = D.record.seasons[f.year], el = f.c.g.children[i]; if (!el) return; [...f.c.g.children].forEach(x => x.classList.toggle('on', x === el)); $('.xm-say', f).textContent = f.line(s.bins[i]); if (loud) say(f, f.line(s.bins[i])); }, at = e => f.c.near(e, D.record.seasons[f.year].bins, e.pointerType === 'mouse' ? 26 : 44);
      host.addEventListener('pointermove', e => { if (moved(e)) on(at(e)); }); host.addEventListener('click', e => on(at(e), true)); host.addEventListener('focusin', e => on([...f.c.g.children].indexOf(e.target.closest('.dots > g')), true));
    }
    f.line = b => L(`When it said about ${pct(b[0])}, the home team won ${pct(b[1])} of ${b[2]} game${b[2] > 1 ? 's' : ''}.`, `它说约 ${pct(b[0])} 时，主队在 ${b[2]} 场里赢了 ${pct(b[1])}。`);
    f.c = chart($('.xm-cal', f), L('chance it gave the home team', '它给主队的胜率'), L('home team won more than it said', '主队赢得比它说的多'), L('won less than it said', '赢得比它说的少'), L('Chances it gave across, share of games won upwards', '横轴是它给的概率，纵轴是实际赢球的比例'));
    f.plot = loud => {
      const s = D.record.seasons[f.year], { g, X, Y } = f.c, u = Y(0) - Y(1); while (g.children.length < s.bins.length) g.insertAdjacentHTML('beforeend', '<g tabindex="0" role="img"><line/><circle/></g>'); while (g.children.length > s.bins.length) g.lastChild.remove();
      s.bins.forEach((b, i) => { const el = g.children[i], e = Math.sqrt(b[0] * (1 - b[0]) / b[2]), [l, c] = el.children; el.classList.remove('on'); el.style.transform = `translate(${X(b[0])}px,${Y(b[1])}px)`; l.setAttribute('y1', -Math.min(1 - b[1], e) * u); l.setAttribute('y2', Math.min(b[1], e) * u); c.setAttribute('r', clamp(Math.sqrt(b[2]) * .85, 3, 16)); el.setAttribute('aria-label', f.line(b)); });
      const t = L(`${seasonName(f.year)}: it picked ${num(s.right)} winners out of ${num(s.games)}. A dot on the line means the chance was right.`, `${seasonName(f.year)} 赛季：${num(s.games)} 场猜中 ${num(s.right)} 场。点落在线上，说明概率给得准。`); $('.xm-say', f).textContent = t; if (loud) say(f, t);
    }; f.plot();
  }

  function drawMarket(f) {
    const pts = D.points || [], who = new Map(); pts.forEach((v, i) => { if (!who.has(v[0])) who.set(v[0], []); who.get(v[0]).push({ i, n: v[1], m: v[2], s: v[3] }); }); who.forEach(v => v.sort((a, b) => a.n - b.n));
    const widest = v => v.reduce((a, b) => Math.abs(b.s - b.m) > Math.abs(a.s - a.m) ? b : a), order = [...who].map(([p, v]) => [p, widest(v)]).sort((a, b) => Math.abs(b[1].s - b[1].m) - Math.abs(a[1].s - a[1].m));
    if (!f.dataset.made) {
      f.dataset.made = 1; const head = ['', L('market', '市场'), 'StatsEye'];
      body(f).innerHTML = `${order.length ? `<p class="xm-line">${select('who', order[0][0], order.map(([p]) => [p, name(p)]), L('Which player', '哪位球员'))} ${L('and everyone else', '和其他所有人')}</p><div class="xm-cal"></div>` : ''}<p class="q-say xm-say">${L('No market prices for players were available.', '没有可用的球员市场价格。')}</p>${order.length ? more(L('Where they differ most', '分歧最大的地方'), table(head, order.slice(0, 8).map(([p, b]) => [L(`${name(p)}, ${b.n} points or more`, `${name(p)}，${b.n} 分以上`), pct(b.m), pct(b.s)]))) : ''}${more(L('Who wins the five games', '五场比赛谁赢'), table(head, D.games.map(g => [L(`${team(g.home)} beat ${team(g.away)}`, `${team(g.home)}赢${team(g.away)}`), g.market.p == null ? '—' : pct(g.market.p), pct(g.p)])))}`;
      if (!order.length) return; const host = $('.xm-cal', f), at = e => f.c.near(e, pts.map(v => [v[2], v[3]]), e.pointerType === 'mouse' ? 26 : 44); f.who = order[0][0];
      host.addEventListener('pointermove', e => { if (!moved(e)) return; const i = at(e); if (i >= 0) f.show(pts[i][0], false, i); }); host.addEventListener('click', e => { const i = at(e); if (i >= 0) f.show(pts[i][0], true, i); }); $('[data-f="who"]', f).addEventListener('change', e => f.show(e.target.value, true));
    }
    if (!order.length) return; const c = f.c = chart($('.xm-cal', f), L('the market’s chance', '市场给的概率'), L('StatsEye thinks it likelier', 'StatsEye 认为更可能'), L('the market thinks it likelier', '市场认为更可能'), L('Each dot is one player reaching one number of points: the market’s chance across, StatsEye’s chance up.', '每个点是一名球员得到某个分数：横轴是市场的概率，纵轴是 StatsEye 的概率。')), { X, Y } = c;
    c.g.innerHTML = [...who].map(([p, v]) => `<g class="who" data-who="${p}"><path d="${v.map((b, i) => `${i ? 'L' : 'M'}${X(b.m).toFixed(1)} ${Y(b.s).toFixed(1)}`).join('')}"/>${v.map(b => `<line x1="${X(b.m)}" x2="${X(b.m)}" y1="${Y(b.s)}" y2="${Y(b.m)}"/><circle cx="${X(b.m)}" cy="${Y(b.s)}" r="4"/><text x="${X(b.m) + (Y(b.s) > Y(.1) ? -4 : 8)}" y="${Y(b.s) + (Y(b.s) > Y(.1) ? -9 : 16)}">${b.n}+</text>`).join('')}</g>`).join('');
    f.show = (p, loud, n) => { f.who = p; $('[data-f="who"]', f).value = p; $$('.who', c.g).forEach(g => { const on = g.dataset.who === p; g.classList.toggle('on', on); if (on && g !== c.g.lastChild) c.g.append(g); }); const v = who.get(p), b = v.find(x => x.i === n) || widest(v), t = L(`${full(p)}, ${b.n} points or more: the market says ${pct(b.m)}, StatsEye ${pct(b.s)}.`, `${full(p)}得到 ${b.n} 分以上：市场说 ${pct(b.m)}，StatsEye 说 ${pct(b.s)}。`); $('.xm-say', f).textContent = t; if (loud) say(f, t); }; f.show(f.who);
  }

  // ------------------------------------------------------------------ wiring
  const FIG = { 'xm-players': drawPlayers, 'xm-ask': drawAsk, 'xm-what': drawWhat, 'xm-day': drawDay, 'xm-record': drawRecord, 'xm-market': drawMarket };
  const loaded = fetch(slate.dataset.src).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { D = d; });
  // A game chosen in one figure is drawn in the others only once the reader comes near them.
  function follow(f) {
    let near = true, stale = false; const go = () => { stale = false; window.inTurn(f.draw); }; redraw.push(() => { if (near) go(); else stale = true; });
    new IntersectionObserver(e => { near = e[e.length - 1].isIntersecting; if (near && stale) go(); }, { rootMargin: '300px 0px' }).observe(f);
  }
  function start(f, fn, follows) { loaded.then(() => window.inTurn(() => { f.draw = () => fn(f); f.draw(); f.classList.add('ready'); if (follows) follow(f); })).catch(e => { console.error(e); window.figureFailed(f); }); }
  start(slate, drawSlate, true);
  for (const [id, fn] of Object.entries(FIG)) { const f = document.getElementById(id); if (f) window.whenNear(f, () => start(f, fn, ['xm-players', 'xm-ask', 'xm-what'].includes(id))); }

  // Canvases follow their own size. What is laid out for a width is drawn again when that changes.
  let was = innerWidth, later;
  addEventListener('resize', () => { if (innerWidth === was) return; was = innerWidth; clearTimeout(later); later = setTimeout(() => ['xm-record', 'xm-market'].forEach(id => { const f = document.getElementById(id); if (f && f.draw) f.draw(); }), 180); });
  document.addEventListener('click', e => {
    const f = e.target.closest('.xm'), b = e.target.closest('button');
    if (f && b && D) {
      const pick = b.closest('[data-pick]'), what = pick && pick.dataset.pick;
      if (what === 'game') { choose(b.dataset.k); const g = D.games[S.game]; say(f, `${team(g.home)} ${pct(g.p)}${COMMA}${team(g.away)} ${other(g.p)}`); }
      else if (what === 'stat') { S.stat = b.dataset.k; f.draw(); }
      else if ((what === 'view' || what === 'light') && hero.sims) { hero[what] = b.dataset.k; arrange(f); words(f, true); }
      else if (b.classList.contains('drop')) { conds.splice(+b.closest('.xm-cond').dataset.i, 1); f.draw(); $('[data-add] button:not(:disabled)', f).focus({ preventScroll: true }); }
      else if (b.closest('[data-add]') && conds.length < 5) {
        const g = D.games[S.game], used = conds.filter(c => c.k === 'player').map(c => c.p), free = bestOf(g).find(v => !used.includes(v.id)), k = b.dataset.k; if (k === 'player' && !free) return;
        conds.push(k === 'win' ? { k, v: g.p > .5 ? g.home : g.away } : k === 'player' ? { k, p: free.id, s: 'pts', n: Math.max(5, Math.round(free.pts / 5) * 5) } : k === 'total' ? { k, d: '>', n: Math.round(g.total / 5) * 5 } : k === 'margin' ? { k, d: '<', n: 5 } : { k }); f.draw(); const c = $('.xm-cond:last-child select, .xm-cond:last-child .drop', f); if (c) c.focus({ preventScroll: true });
      }
      return;
    }
    const a = e.target.closest('a.act[href^="#xm-"]');
    if (a) loaded.then(() => {
      const d = a.dataset, t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return;
      if (d.q) { t.next = JSON.parse(d.q); t.cover = 'guess' in d; t.dataset.g = ''; } if (d.p) t.next4 = d.p;
      if (d.stat) { S.stat = d.stat; P.pin = null; } if (t === slate) { hero.view = 'margin'; hero.light = 'all'; }
      if (d.game) choose(D.games.findIndex(g => g.home === d.game));
    });
  });
  document.addEventListener('change', e => {
    const f = e.target.closest('.xm'), s = e.target.closest('select'); if (!f || !s) return; const k = s.dataset.f; if (k === 'game') { choose(s.value); return; }
    const row = s.closest('.xm-cond'); if (!row) return; const c = conds[+row.dataset.i]; c[k] = k === 'n' ? +s.value : s.value;
    if (k === 's') { c.n = LEAST[c.s]; f.draw(); $(`.xm-cond[data-i="${conds.indexOf(c)}"] [data-f="s"]`, f).focus({ preventScroll: true }); } else answer(f);
  });
})();
