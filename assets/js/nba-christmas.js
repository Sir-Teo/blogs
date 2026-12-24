/* "Five games on Christmas Day": StatsEye's forecasts, and 3,000 simulated games of each one to look at and
   ask questions of. No libraries. The 3D floor is in nba-christmas-arena.js, loaded when it is needed; the other
   figures are 2D canvases with ordinary buttons on top. Both languages are written here, so there is no words file.
   Every number, name and list comes from assets/data/nba-christmas, which is written again after late news. */
(function () {
  'use strict';
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], slate = document.getElementById('xm-slate');
  if (!slate) return;
  const here = document.currentScript.src, zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => zh ? cn : en;
  const TEAM = { SAS: ['Spurs', '马刺'], NYK: ['Knicks', '尼克斯'], MIA: ['Heat', '热火'], BOS: ['Celtics', '凯尔特人'], PHI: ['76ers', '76人'], LAL: ['Lakers', '湖人'], OKC: ['Thunder', '雷霆'], MIN: ['Timberwolves', '森林狼'], DEN: ['Nuggets', '掘金'], GSW: ['Warriors', '勇士'] };
  // A light colour for each team on the dark stage, and a second one for when two teams in a game look alike.
  const INK = { SAS: ['#dfe9f5', '#8fa9c4'], NYK: ['#ff8a3c', '#5f9dff'], MIA: ['#ff5a74', '#ffb347'], BOS: ['#62e6a0', '#d9c08a'], PHI: ['#5f9dff', '#ff6b7d'], LAL: ['#ffc83d', '#b794ff'], OKC: ['#45b6ff', '#ff8455'], MIN: ['#b4e45a', '#7fb7d6'], DEN: ['#ffcb47', '#ff7f6e'], GSW: ['#5c94ff', '#ffd34d'] };
  const GOLD = '#ffc46b', CREAM = '#fff6e6';
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), rgba = (h, a) => `rgba(${rgb(h)},${a})`;
  function inks(g) {
    if (g.ink) return g.ink; const home = INK[g.home][0], far = c => { const a = rgb(c), b = rgb(home); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
    return g.ink = { home, away: far(INK[g.away][0]) > 110 ? INK[g.away][0] : INK[g.away][1] };
  }
  const team = t => TEAM[t][zh ? 1 : 0], esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pct = (v, d = 0) => v > 0 && v < .01 && !d ? '<1%' : v < 1 && v >= .995 && !d ? '>99%' : (v * 100).toFixed(d) + '%', other = p => (100 - Math.round(p * 100)) + '%', num = v => v.toLocaleString('en-US');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), noise = i => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, small = () => innerWidth <= 700;
  const S = window.__xm = { game: 0, stat: 'pts' };
  let D; const full = p => D.names[p] ? D.names[p][zh ? 1 : 0] : p, name = p => esc(full(p));
  const last = p => { const n = full(p); return esc(zh ? n.split('·').pop() : n.replace(/ (Jr\.?|Sr\.?|I{2,3}|IV)$/, '').split(' ').slice(1).join(' ') || n); };
  const base = slate.dataset.src.replace(/christmas\.json.*/, ''), body = f => $('.xm-body', f), say = (f, t) => { const s = $('.xm-status', f); if (s) s.textContent = t; };
  const when = t => new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }).format(t * 1000);
  const whole = (p, home) => home ? Math.round(p * 100) : 100 - Math.round(p * 100); // a side's chance as the page writes it
  const COMMA = L(', ', '，'), STOP = L('.', '。');
  const redraw = [];
  function choose(i) { if (i < 0 || !D.games[i]) return; S.game = +i; redraw.forEach(f => f()); }

  // ------------------------------------------------------------------ pieces every figure shares
  const seg = (what, now, items, label) => `<div class="xm-seg" role="group" aria-label="${label}" data-pick="${what}">${items.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${String(k) === String(now)}">${t}</button>`).join('')}</div>`;
  const pickGames = () => `<div class="xm-strip mini" role="group" aria-label="${L('Which game', '哪一场')}" data-pick="game">${D.games.map((g, i) => { const c = inks(g); return `<button type="button" data-k="${i}" aria-pressed="${i === S.game}" aria-label="${team(g.away)} @ ${team(g.home)}" style="--a:${c.away};--h:${c.home}"><span class="long"><i class="a"></i>${team(g.away)}</span><span class="long"><i class="h"></i>${team(g.home)}</span><span class="short"><i class="a"></i>${g.away}</span><span class="short"><i class="h"></i>${g.home}</span></button>`; }).join('')}</div>`;
  const press = (box, k) => $$('[data-k]', box).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === String(k))));

  // A canvas that draws only while it is on screen and only while something in it is changing.
  // draw(pen, width, height, ms) returns true to be called again for the next frame.
  function stage(host, label, draw) {
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', label); host.prepend(canvas);
    const s = { canvas, w: 0, h: 0, seen: false, last: 0, asked: false };
    const frame = t => {
      s.asked = false; if (!s.seen || !s.w) return; const dt = s.last ? Math.min(60, t - s.last) : 16, k = Math.min(devicePixelRatio || 1, 2), W = Math.round(s.w * k), H = Math.round(s.h * k);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      pen.setTransform(k, 0, 0, k, 0, 0); pen.clearRect(0, 0, s.w, s.h); s.last = t; if (draw(pen, s.w, s.h, dt, s)) s.wake(); else s.last = 0;
    };
    s.wake = () => { if (!s.asked && s.seen) { s.asked = true; requestAnimationFrame(frame); } };
    s.size = () => { const r = host.getBoundingClientRect(); if (r.width && (r.width !== s.w || r.height !== s.h)) { s.w = r.width; s.h = r.height; if (s.onSize) s.onSize(); s.wake(); } };
    new ResizeObserver(s.size).observe(host); s.size();
    new IntersectionObserver(e => { s.seen = e[e.length - 1].isIntersecting; s.last = 0; s.wake(); if (s.seen && s.onSeen) s.onSeen(); }, { rootMargin: '60px 0px' }).observe(host);
    return s;
  }
  // When something cannot be fetched: say so where the picture would be, and offer another try.
  const trouble = (box, again) => { let el = $('.xm-lost', box); if (!el) { el = document.createElement('div'); el.className = 'xm-lost'; box.append(el); } el.innerHTML = `<svg viewBox="-50 -28 100 56" aria-hidden="true"><path d="M-47-25h94v50h-94zM0-25v50M-47-8h19v16h-19M47-8h-19v16h19M-47-22h5.3a23.75 23.75 0 0 1 0 44h-5.3M47-22h-5.3a23.75 23.75 0 0 0 0 44h5.3"/><circle r="6"/></svg><p>${L('The simulated games didn’t load.', '模拟比赛没有加载出来。')}</p><button type="button" class="xm-btn go">${L('Try again', '再试一次')}</button>`; box.classList.add('lost'); $('button', el).onclick = e => { e.stopPropagation(); box.classList.remove('lost'); el.remove(); again(); }; };
  const mended = box => { const el = $('.xm-lost', box); if (el) el.remove(); box.classList.remove('lost'); };
  // Starts fn the first time a good part of the element is on screen, so its opening move is seen.
  function whenSeen(el, fn) { const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); fn(); } }, { threshold: .3 }); o.observe(el); }
  const glows = {}; // a soft round light, painted once per colour
  function glow(ink) {
    if (glows[ink]) return glows[ink]; const c = document.createElement('canvas'), p = c.getContext('2d'); c.width = c.height = 64; const g = p.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff'); g.addColorStop(.16, ink); g.addColorStop(.3, rgba(ink, .5)); g.addColorStop(1, rgba(ink, 0)); p.fillStyle = g; p.fillRect(0, 0, 64, 64); return glows[ink] = c;
  }
  const FONT = zh ? '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", Inter, sans-serif' : 'Inter, -apple-system, "Segoe UI", sans-serif';

  // ------------------------------------------------------------------ the simulated games
  const STAT = { pts: [L('Points', '得分'), 0, 30], reb: [L('Rebounds', '篮板'), 1, 10], ast: [L('Assists', '助攻'), 2, 8], fg3: [L('Threes', '三分'), 3, 4] };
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
  const score = (g, r) => { const c = inks(g), row = (t, v, ink, won) => `<span class="${won ? 'won' : ''}" style="--c:${ink}"><i></i>${team(t)} <b>${v}</b></span>`; return `<p class="xm-final">${row(g.away, r.away, c.away, r.away > r.home)}${row(g.home, r.home, c.home, r.home > r.away)}</p>`; };
  const starsOf = g => [g.away, g.home].flatMap(t => g.players.filter(p => p.t === t && [...g.keep[0], ...g.keep[1]].includes(p.id)).sort((a, b) => b.pts * b.play - a.pts * a.play).slice(0, 4));
  const tellGame = (f, g, r) => say(f, `${team(g.away)} ${r.away}${COMMA}${team(g.home)} ${r.home}${extra(r.ot)}${STOP}${L(' ', '')}${plain(r)}${STOP}`);
  const plain = r => r.lines.slice(0, 3).map(v => L(`${full(v.p)} ${v.pts}`, `${full(v.p)} ${v.pts} 分`)).join(L(', ', '，'));

  // ------------------------------------------------------------------ 1. the five games, on a floor
  const line = g => { const s = g.market.spread; return s === 0 ? L('even', '持平') : `${s < 0 ? team(g.home) : team(g.away)} −${Math.abs(s)}`; };
  const ours = g => `${g.margin > 0 ? team(g.home) : team(g.away)} −${Math.abs(g.margin).toFixed(1)}`;
  const result = g => D.results && D.results[g.id];
  const hero = { view: 'margin', star: null, light: null, pick: -1 };
  const LIGHTS = [
    ['close', L('Decided by 5 or fewer', '分差不超过 5 分'), (s, o) => Math.abs(s.a[o + 1] - s.a[o + 2]) <= 5], ['rout', L('Won by 20 or more', '赢 20 分以上'), (s, o) => Math.abs(s.a[o + 1] - s.a[o + 2]) >= 20],
    ['overtime', L('Overtime', '打进加时'), (s, o) => s.a[o] > 0], ['forty', L('Somebody scores 40', '有人得到 40 分'), (s, o) => { for (let i = o + 3; i < o + s.size; i += 4) if (s.a[i] >= 40) return true; return false; }],
    ['triple', L('A triple-double', '有人拿到三双'), (s, o) => { for (let i = o + 3; i < o + s.size; i += 4) if (s.a[i] >= 10 && s.a[i + 1] >= 10 && s.a[i + 2] >= 10) return true; return false; }]];

  function drawSlate(f) {
    if (!f.dataset.made) makeSlate(f);
    const g = D.games[S.game], c = inks(g), r = result(g); f.style.setProperty('--a', c.away); f.style.setProperty('--h', c.home);
    press($('.xm-strip', f), S.game); hero.light = null; hero.pick = -1; hero.star = starsOf(g).sort((a, b) => b.pts * b.play - a.pts * a.play)[0].id;
    $('.xm-side.a', f).innerHTML = `<b>${other(g.p)}</b><span>${L(`${team(g.away)} win`, `${team(g.away)}赢`)}</span>`; $('.xm-side.h', f).innerHTML = `<b>${pct(g.p)}</b><span>${L(`${team(g.home)} win`, `${team(g.home)}赢`)}</span>`;
    $('.xm-mid', f).innerHTML = r ? `<b>${r[1]}–${r[0]}</b><span>${L(`final, forecast ${g.score[1]}–${g.score[0]}`, `终场，预测 ${g.score[1]}–${g.score[0]}`)}</span>` : `<b>${g.score[1]}–${g.score[0]}</b><span>${L('expected score', '预计比分')}</span>`;
    $('.xm-lights', f).innerHTML = `<p class="xm-h">${L('Light up the games with…', '点亮这样的比赛')}</p><div>${LIGHTS.map(([k, t]) => `<button type="button" class="xm-tile" data-light="${k}" aria-pressed="false"><b>${pct(g.sim[k])}</b><span>${t}</span></button>`).join('')}</div>`;
    $('.xm-star', f).innerHTML = starsOf(g).map(p => `<option value="${p.id}"${p.id === hero.star ? ' selected' : ''}>${name(p.id)}</option>`).join('');
    const top = Math.max(3, ...Object.values(g.why).map(Math.abs)), why = [['teams', L('How the teams have played', '两队的表现')], ['players', L('Who is on the floor', '场上的人')], ['court', L('Home court', '主场')], ['rest', L('Rest', '休息')]].filter(([k]) => Math.abs(g.why[k] || 0) >= .05)
      .map(([k, t]) => { const v = g.why[k]; return `<li><span>${t}</span><i class="${v > 0 ? 'h' : 'a'}" style="--w:${(Math.abs(v) / top * 46).toFixed(1)}px"></i><b>${team(v > 0 ? g.home : g.away)} +${Math.abs(v).toFixed(1)}</b></li>`; }).join('');
    const stakes = [g.away, g.home].map(t => { const s = g.stakes[t] || {}, v = s.playoffs || s.title; return v ? `<li><span>${team(t)}: ${s.playoffs ? L('makes the playoffs', '打进季后赛') : L('wins the title', '夺冠')}</span><b>${L(`${pct(v[2])} if they lose, ${pct(v[1])} if they win`, `输了 ${pct(v[2])}，赢了 ${pct(v[1])}`)}</b></li>` : ''; }).join('');
    $('.xm-deep', f).innerHTML = `<div><p class="xm-h">${L('What moves the forecast, in points', '这个预测由什么推动（分）')}</p><ul class="xm-why">${why}</ul></div><div><p class="xm-h">${L('Points and stakes', '总分，和这场的影响')}</p><ul class="xm-list"><li><span>${L('Both teams’ points', '两队总分')}</span><b>${g.total.toFixed(0)}</b></li><li><span>${L('Four times in five', '五次里有四次在')}</span><b>${Math.round(g.t80[0])}–${Math.round(g.t80[1])}</b></li>${g.market.total == null ? '' : `<li><span>${L('Betting line on the total', '总分盘口')}</span><b>${g.market.total}</b></li>`}${stakes}</ul></div>`;
    showArena(f);
  }
  function makeSlate(f) {
    f.dataset.made = 1;
    const cards = D.games.map((g, i) => { const c = inks(g), r = result(g), lead = g.p >= .5; return `<button type="button" data-k="${i}" aria-pressed="${i === S.game}" style="--a:${c.away};--h:${c.home};--p:${(1 - g.p) * 100}%" aria-label="${team(g.away)} @ ${team(g.home)}, ${L(`${when(g.tip)} Eastern`, `美东 ${when(g.tip)}`)}. ${team(g.away)} ${other(g.p)}, ${team(g.home)} ${pct(g.p)}">
      <small>${when(g.tip).replace(/:00/, small() && !zh ? '' : ':00')}<span class="long"> ${L('ET', '')}</span></small><span class="row${lead ? '' : ' up'}"><i class="a"></i><em class="long">${team(g.away)}</em><em class="short a">${g.away}</em><b>${other(g.p)}</b></span><span class="row${lead ? ' up' : ''}"><i class="h"></i><em class="long">${team(g.home)}</em><em class="short h">${g.home}</em><b>${pct(g.p)}</b></span><u></u><small class="long">${r ? L(`final ${r[1]}–${r[0]}`, `终场 ${r[1]}–${r[0]}`) : L(`expected ${g.score[1]}–${g.score[0]}`, `预计 ${g.score[1]}–${g.score[0]}`)}</small></button>`; }).join('');
    body(f).innerHTML = `<div class="xm-stage"><div class="xm-strip" role="group" aria-label="${L('The five games', '五场比赛')}" data-pick="game">${cards}</div>
      <div class="xm-arena" tabindex="0" role="application" aria-label="${L('The floor. Left and right arrow keys go through the games by margin.', '球场。按左右方向键，可以按分差逐场查看。')}"><canvas role="img" aria-label="${L('Simulated games as balls on a basketball floor', '一场场模拟比赛，画成球场上的球')}"></canvas><div class="xm-side a"></div><div class="xm-mid"></div><div class="xm-side h"></div><div class="xm-tags" aria-hidden="true"></div><i class="xm-lead" hidden></i><div class="xm-card" hidden></div></div>
      <div class="xm-bar">${seg('view', 'margin', [['margin', L('Margin', '分差')], ['total', L('Margin and points', '分差和总分')], ['star', L('A star’s points', '球星得分')]], L('How to pile the games', '怎么堆这些比赛'))}<label class="xm-field" data-star hidden><span class="sr">${L('Which star', '哪位球星')}</span><select class="xm-star"></select></label><button type="button" class="xm-btn go" data-pull>${L('Pull out a game', '抽一场看看')}</button></div>
      <p class="xm-say"></p><div class="xm-lights"></div><details class="xm-more"${small() ? '' : ' open'}><summary>${L('Why this forecast, and what is at stake', '预测的理由和这场的分量')}</summary><div class="xm-deep"></div></details></div>`;
    const box = $('.xm-arena', f); let arena, down = null, tries = 0;
    f.open = () => {
      const from = new URL('nba-christmas-arena.js', here); if (tries++) from.search = `?again=${tries}`; // a module that failed once is not asked for again under the same name
      f.wait = import(from).then(m => {
        arena = f.arena = new m.Arena($('canvas', box), { still, onPlace: () => tags(f), onLost: () => labelArena(f), onShape: () => showArena(f, true) }); new ResizeObserver(() => { arena.header = box.clientHeight < 330 ? 34 : box.clientWidth < 560 ? 88 : 96; arena.resize(); }).observe(box); arena.resize();
        return new Promise(done => arena.whenReady(done));
      }).then(() => {
        new IntersectionObserver(e => arena.setVisible(e[e.length - 1].isIntersecting), { rootMargin: '40px 0px' }).observe(box);
        return new Promise(done => whenSeen(box, done));
      }).then(() => arena); f.wait.catch(() => {});
    };
    f.open();
    const at = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    // Dragging sideways walks round the floor; a tap or a mouse over a ball reads it. Up and down still scrolls the page.
    const two = new Map(); let gap = 0;
    box.addEventListener('pointerdown', e => { if (!arena || e.target.closest('button')) return; two.set(e.pointerId, e.clientX); down = { x: e.clientX, at: at(e), moved: 0, v: 0, t: e.timeStamp }; gap = 0; arena.spin = 0; });
    box.addEventListener('pointermove', e => {
      if (!arena) return;
      if (two.size === 2 && two.has(e.pointerId)) { two.set(e.pointerId, e.clientX); const [p, q] = [...two.values()], d = Math.abs(p - q); if (gap) arena.closer(d / gap); gap = d; if (down) down.moved = 99; return; }
      if (down) { const dx = e.clientX - down.x; down.moved += Math.abs(dx); down.x = e.clientX; if (down.moved > 5) { box.setPointerCapture(e.pointerId); box.classList.add('held'); arena.turn(-dx * .0045); down.v = mix(down.v, -dx * .0045 / Math.max(8, e.timeStamp - down.t), .5); } down.t = e.timeStamp; }
      else if (e.pointerType === 'mouse') { const i = arena.nearest(...at(e), 4); if (i >= 0 && !hero.held) pull(f, i); else if (i < 0 && !hero.held) pull(f, -1); }
    });
    const up = e => { two.delete(e.pointerId); box.classList.remove('held'); if (!down) return; const d = down; down = null; if (e.type === 'pointercancel') return; if (d.moved > 5) { if (e.timeStamp - d.t < 80) arena.fling(clamp(d.v, -.003, .003)); return; } const i = arena.nearest(...d.at, e.pointerType === 'mouse' ? 4 : 26); hero.held = i >= 0; pull(f, i, true); };
    ['pointerup', 'pointercancel'].forEach(k => box.addEventListener(k, up)); box.addEventListener('pointerleave', () => { if (!down && !hero.held && arena) pull(f, -1); });
    box.addEventListener('wheel', e => { if (!e.ctrlKey || !arena) return; e.preventDefault(); arena.closer(Math.exp(-e.deltaY * .01)); }, { passive: false });
    box.addEventListener('dblclick', () => { if (arena) { arena.yaw = 0; arena.zoom = 1; arena.wake(); } });
    box.addEventListener('keydown', e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === 'Escape') { hero.held = false; pull(f, -1, true); } if (!by || !hero.order) return; e.preventDefault(); const k = hero.order.indexOf(hero.pick); hero.held = true; pull(f, hero.order[k < 0 ? hero.order.length >> 1 : clamp(k + by * (e.shiftKey ? 100 : 1), 0, hero.order.length - 1)], true); });
    f.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.light) light(f, hero.light === b.dataset.light ? null : b.dataset.light);
      else if ('pull' in b.dataset && hero.sims) { const from = hero.mask ? hero.order.filter(i => hero.mask[i]) : hero.order; if (!from.length) return; hero.held = true; pull(f, from[Math.floor(Math.random() * from.length)], true); }
    });
    $('.xm-star', f).addEventListener('change', e => { hero.star = e.target.value; showArena(f, true); });
  }
  const idle = (f, off) => { $$('.xm-bar button, .xm-bar select, .xm-lights button', f).forEach(b => { b.disabled = off; }); };
  let heroTurn = 0;
  async function showArena(f, kept) {
    const my = ++heroTurn, g = D.games[S.game], c = inks(g); let s, arena; press($('[data-pick="view"]', f), hero.view); $('[data-star]', f).hidden = hero.view !== 'star'; words(f);
    try { [s, arena] = await Promise.all([sims(g), f.wait]); } catch (e) { if (my === heroTurn) { idle(f, true); trouble($('.xm-arena', f), () => { if (!f.arena) f.open(); showArena(f); }); say(f, L('The simulated games didn’t load.', '模拟比赛没有加载出来。')); } return; }
    if (my !== heroTurn) return;
    idle(f, false); mended($('.xm-arena', f)); const n = s.n, fresh = hero.on !== s, first = !arena.n, col = s.col(hero.star), margin = new Float32Array(n), total = new Float32Array(n), star = new Float32Array(n); let sum = 0;
    for (let i = 0; i < n; i++) { const o = i * s.size; margin[i] = s.a[o + 1] - s.a[o + 2]; total[i] = s.a[o + 1] + s.a[o + 2]; sum += total[i]; star[i] = col < 0 || !(s.a[o + col] || s.a[o + col + 1] || s.a[o + col + 2] || s.a[o + col + 3]) ? -1 : s.a[o + col]; }
    const most = Math.max(48, ...star), step = 78 / most; hero.starX = v => -34 + v * step; hero.sims = s; hero.held = false; hero.pick = -1; hero.star4 = star; hero.out = star.filter(v => v < 0).length / n;
    if (fresh) { hero.order = Array.from({ length: n }, (_, i) => i).sort((a, b) => margin[a] - margin[b]); await window.inTurn(() => { if (my === heroTurn) arena.setLook({ ...c, awayName: team(g.away), homeName: team(g.home), p: g.p }); }); if (my !== heroTurn) return; } // painting the floor is a task of its own
    hero.on = s; hero.middle = sum / n; hero.mask = null; hero.light = kept ? hero.light : null;
    await window.inTurn(() => { if (my === heroTurn) arena.show(hero.view, { margin, total, star, starX: hero.starX, middle: hero.middle }, { drop: first }); }); if (my !== heroTurn) return;
    const marks = [], r = result(g), high = Math.max(20, arena.most + 3);
    if (hero.view === 'star') { const p = g.players.find(v => v.id === hero.star); if (p) marks.push({ x: hero.starX(p.pts), ink: CREAM, high, text: L(`average ${p.pts.toFixed(1)}`, `平均 ${p.pts.toFixed(1)}`), left: false }); }
    else {
      const flip = g.market.spread != null && -g.market.spread < g.margin; // the one further left has its label on the left
      if (hero.view === 'margin') marks.push({ x: g.margin, ink: CREAM, high, text: `StatsEye: ${ours(g)}`, left: g.market.spread != null && !flip });
      if (hero.view === 'margin' && g.market.spread != null) marks.push({ x: -g.market.spread, ink: GOLD, dash: true, high, text: L(`betting line: ${line(g)}`, `盘口：${line(g)}`), left: flip });
      if (hero.view === 'margin' && r) marks.push({ x: r[0] - r[1], ink: '#8dffb8', high: high + 4.5, top: true, text: L(`it ended here: ${r[1]}–${r[0]}`, `实际：${r[1]}–${r[0]}`), left: r[0] - r[1] < 0 });
    }
    // Ticks on the wood at every ten, and in the spread-out view a line across the floor for every forty points.
    const guides = []; if (hero.view === 'margin') for (let v = -40; v <= 40; v += 10) guides.push([v, 3.2, v, 4.6, .8]); if (hero.view === 'star') for (let v = 0; v <= 60; v += 10) guides.push([hero.starX(v), 3.2, hero.starX(v), 4.6, .8]);
    hero.rungs = hero.view === 'total' ? range(Math.ceil((hero.middle - 72) / 40) * 40, hero.middle + 72, 40) : []; for (const v of hero.rungs) guides.push([-47, (hero.middle - v) * .3, 72, (hero.middle - v) * .3, .42]);
    hero.marks = marks; arena.setMarks(marks, guides); labelArena(f); buildTags(f); $('.xm-card', f).hidden = true; if (kept && hero.light) light(f, hero.light); words(f);
  }
  function labelArena(f) { const g = D.games[S.game], c = $('.xm-arena canvas', f); if (c) c.setAttribute('aria-label', L(`${team(g.away)} at ${team(g.home)}: 3,000 simulated games as balls on a basketball floor. ${team(g.home)} win ${pct(g.p)}.`, `${team(g.away)}客场对${team(g.home)}：3,000 场模拟比赛，一场一个球，堆在球场上。${team(g.home)}获胜的概率是 ${pct(g.p)}。`)); }
  function words(f) {
    const g = D.games[S.game]; if (hero.light) return;
    $('.xm-say', f).textContent = hero.told = hero.view === 'margin' ? L(`Each ball is one simulated game, dropped where it ended: on the left if the ${team(g.away)} won, on the right if the ${team(g.home)} did, one foot of floor for every point.`, `一个球是一场模拟比赛，落在它结束的地方：左边是${team(g.away)}赢，右边是${team(g.home)}赢，一英尺地板就是一分。`)
      : hero.view === 'total' ? L('The same games, spread out. Left and right is still the margin. The further back a ball sits, the more points the two teams scored together.', '还是这些比赛，铺开来看。左右仍是分差；越靠后，两队加起来得分越多。')
      : L(`The same games, sorted by what ${full(hero.star)} scores. The colour says who won.`, `还是这些比赛，按${full(hero.star)}的得分排开。颜色表示谁赢。`) + (hero.out > .03 ? L(` The block on the left is the ${pct(hero.out)} he sits out.`, `左边那一堆是他没有出场的 ${pct(hero.out)}。`) : '');
  }
  function light(f, key) {
    hero.light = key; hero.held = false; if (hero.pick >= 0) pull(f, -1); const s = hero.sims; $$('[data-light]', f).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.light === key))); if (!s || !f.arena) return;
    if (!key) { hero.mask = null; f.arena.light(null); words(f); return; }
    const [, label, is] = LIGHTS.find(v => v[0] === key), mask = new Uint8Array(s.n); let n = 0; for (let i = 0; i < s.n; i++) if (is(s, i * s.size)) { mask[i] = 1; n++; }
    hero.mask = mask; f.arena.light(mask); const here_ = pct(n / s.n), all = pct(D.games[S.game].sim[key]), t = L(`${label}: ${num(n)} of these ${num(s.n)} games are lit (${here_}).`, `${label}：这 ${num(s.n)} 场里亮了 ${num(n)} 场（${here_}）。`) + (here_ === all ? '' : L(` Over all the games simulated, many more than are kept here, it is ${all}.`, `全部模拟远不止这些，合起来是 ${all}。`)); $('.xm-say', f).textContent = hero.told = t; say(f, t);
  }
  function pull(f, i, loud) { // lift one ball out of the pile and read it
    if (!hero.sims || (i === hero.pick && !loud)) return; hero.pick = i; f.arena.choose(i); const card = $('.xm-card', f), g = D.games[S.game]; if (i < 0) { card.hidden = true; if (f.arena.tight) $('.xm-say', f).textContent = hero.told; return; }
    const r = game(hero.sims, i), fig = v => L(`${v.pts} pts, ${v.reb} reb, ${v.ast} ast`, `${v.pts} 分 ${v.reb} 板 ${v.ast} 助`), ot = r.ot ? `<p class="ot">${L(r.ot > 1 ? `${r.ot} overtimes` : 'overtime', r.ot > 1 ? `${r.ot} 个加时` : '加时')}</p>` : '', best = k => `<ul>${r.lines.slice(0, k).map(v => `<li><span>${last(v.p)}</span> ${fig(v)}</li>`).join('')}</ul>`;
    // On a phone the game is read under the floor, where it hides nothing.
    if (f.arena.tight) { card.hidden = true; $('.xm-say', f).innerHTML = `<span class="xm-read"><span>${score(g, r)}${ot}</span>${best(3)}</span>`; }
    else { card.innerHTML = score(g, r) + ot + best(3); card.hidden = false; tags(f); }
    if (loud) tellGame(f, g, r);
  }
  // Words that belong to a place on the floor are ordinary text moved to where that place is on screen.
  function buildTags(f) {
    const t = []; hero.marks.forEach((m, i) => t.push({ at: [m.x, m.high - (!m.top && i && !m.left === !hero.marks[0].left ? 3.4 : 0), 3.4], text: m.text, cls: `mark${m.left ? ' left' : ''}`, ink: m.ink, edge: true }));
    const front = hero.view === 'total' ? 25.6 : 5.2;
    if (hero.view === 'star') for (let v = 0; v <= 60; v += 10) t.push({ at: [hero.starX(v), 0, front], text: v, cls: 'axis' });
    else for (const v of [-40, -30, -20, -10, 0, 10, 20, 30, 40]) t.push({ at: [v, 0, front], text: v ? L(`by ${Math.abs(v)}`, `${Math.abs(v)} 分`) : L('level', '平'), cls: 'axis' });
    if (hero.view === 'star' && hero.out > 0) t.push({ at: [-42.5, 0, 6.5], text: L('sits out', '不出场') });
    if (hero.view === 'total') hero.rungs.forEach(v => t.push({ at: [47, 0, (hero.middle - v) * .3], text: f.arena.tight ? L(`${v} pts`, `共 ${v} 分`) : L(`${v} points in all`, `两队共 ${v} 分`), cls: 'side' }));
    const box = $('.xm-tags', f); box.innerHTML = t.map(v => `<span class="${v.cls || ''}"${v.ink ? ` style="--c:${v.ink}"` : ''}>${v.text}</span>`).join(''); hero.tags = t.map((v, i) => ({ cls: '', ...v, el: box.children[i], w: box.children[i].offsetWidth })); tags(f);
  }
  function tags(f) {
    const a = f.arena; if (!a || !hero.tags || !a.cam || !a.box) return; const tight = a.box.w < 560;
    for (const t of hero.tags) {
      const [x, y] = a.place(...t.at), side = /side/.test(t.cls); let X = t.edge ? (/left/.test(t.cls) ? x - t.w - 7 : x + 7) : side ? a.box.w - t.w - 12 : x - t.w / 2;
      const off = !t.edge && !side && (X < 2 || X + t.w > a.box.w - 2); if (t.edge || side) X = clamp(X, 6, a.box.w - t.w - 6);
      t.el.style.transform = `translate(${X.toFixed(1)}px,${(y + (t.edge ? -8 : side ? -19 : tight ? 1 : 3)).toFixed(1)}px)`; t.el.style.opacity = off ? 0 : t.edge ? a.shown : 1;
    }
    // The card stands on the outer side of its ball, clear of the pile, with a thin line to it.
    const card = $('.xm-card', f), lead = $('.xm-lead', f); lead.hidden = card.hidden || a.pick < 0; if (lead.hidden) return;
    const p = a.pickAt(), [x, y, , k] = a.place(...p.at), w = card.offsetWidth, h = card.offsetHeight, r = k * .5 * p.scale + 4, right = x > a.box.w / 2, gap = 34, fits = right ? x + r + gap + w < a.box.w - 8 : x - r - gap - w > 8, out = fits ? right : !right, X = clamp(out ? x + r + gap : x - r - gap - w, 8, a.box.w - w - 8), top = a.place(p.at[0], a.tops[a.pick] || 0, 0)[1], Y = clamp(Math.min(y - h / 2, top - 24 - h * (fits ? .5 : 1)), a.header + 6, a.box.h - h - 6);
    card.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; card.style.opacity = lead.style.opacity = a.lift; const from = [out ? x + r : x - r, y], to = [out ? X : X + w, clamp(y, Y + 12, Y + h - 12)], dx = to[0] - from[0], dy = to[1] - from[1]; lead.style.width = Math.hypot(dx, dy) + 'px'; lead.style.transform = `translate(${from[0]}px,${from[1]}px) rotate(${Math.atan2(dy, dx)}rad)`;
  }

  // ------------------------------------------------------------------ 2. the players: a hundred lights each
  // A row is a hundred games of one player, a sample evenly spaced through his 3,000. One line cuts all rows at once.
  const P = { rows: [], at: 30, scale: 60, pin: null, sort: 0, all: false };
  const LEAST = { pts: 25, reb: 10, ast: 8, fg3: 3 };
  function makePlayers(f) {
    f.dataset.made = 1;
    body(f).innerHTML = `<div class="xm-stage">${pickGames()}<div class="xm-bar">${seg('stat', S.stat, Object.entries(STAT).map(([a, v]) => [a, v[0]]), L('Statistic', '数据'))}<button type="button" class="xm-btn" data-all aria-pressed="false">${L('Everybody', '所有人')}</button></div>
      <p class="xm-say big"></p><div class="xm-field2"><div class="xm-line" role="slider" tabindex="0"><b></b></div><div class="xm-rows"></div></div><div class="xm-pin"></div></div>`;
    const field = $('.xm-field2', f), handle = $('.xm-line', f);
    P.view = stage(field, L('For each player, a hundred of his simulated games as dots, from few to many.', '每名球员一百场模拟比赛，一场一个点，从少到多排开。'), drawPlayers2); P.view.onSize = () => { if (P.rows.length) layPlayers(f, true); };
    P.view.wait = true; whenSeen(field, () => { P.view.wait = false; P.k = still ? 1 : 0; P.view.wake(); });
    // The line follows a finger that moves sideways, wherever it starts on the dots. Names and percentages only pick a player.
    let down = null; const value = e => Math.round((e.clientX - field.getBoundingClientRect().left - P.x0) / P.unit + .5);
    const spot = e => { const b = field.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top - P.top, row = P.rows.find(r => y >= r.y && y < r.y + P.tall), line = !!e.target.closest('.xm-line'); return { row, line, plot: line || (x >= P.x0 - 4 && x <= P.x1 && !(small() && row && y - row.y < 20 && x < P.x0 + row.b.firstChild.offsetWidth)) }; };
    const over = row => { if (P.over !== row) { P.over = row; P.view.wake(); } };
    field.addEventListener('pointerdown', e => { const s = spot(e); down = { x: e.clientX, y: e.clientY, ...s, on: s.plot && (s.line || e.pointerType === 'mouse') }; if (down.on) { field.setPointerCapture(e.pointerId); cut(f, value(e)); } });
    field.addEventListener('pointermove', e => { if (!down) { if (e.pointerType === 'mouse') { const s = spot(e); field.style.cursor = s.plot ? 'ew-resize' : s.row ? 'pointer' : ''; over(s.row && s.row.v.id); } return; } if (down.plot && !down.on && Math.abs(e.clientX - down.x) > 6) { down.on = true; field.setPointerCapture(e.pointerId); } if (down.on) cut(f, value(e)); });
    field.addEventListener('pointerup', e => { if (!down) return; const d = down; down = null; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) { if (d.plot && !d.on) cut(f, value(e)); if (d.row && !d.line && (!d.plot || P.pin !== d.row.v.id)) { pin(f, d.row.v.id, true); return; } } tellPlayers(f, true); });
    field.addEventListener('pointerleave', () => over(null));
    field.addEventListener('pointercancel', () => { down = null; });
    handle.addEventListener('keydown', e => { const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 5, PageDown: -5 }[e.key]; if (!by) return; e.preventDefault(); cut(f, P.at + by); tellPlayers(f, true); });
    $('.xm-rows', f).addEventListener('click', e => { const b = e.target.closest('button'); if (b) pin(f, b.dataset.p); });
  }
  let playersTurn = 0;
  async function drawPlayers(f) {
    if (!f.dataset.made) makePlayers(f); const my = ++playersTurn, loud = P.stat && P.stat !== S.stat, g = D.games[S.game], k = STAT[S.stat][1]; press($('.xm-strip', f), S.game); press($('[data-pick="stat"]', f), S.stat); $('[data-all]', f).setAttribute('aria-pressed', String(P.all));
    let s; try { s = await sims(g); } catch (e) { if (my === playersTurn) { trouble($('.xm-field2', f), f.draw); $('.xm-say', f).textContent = ''; } return; } if (my !== playersTurn) return; mended($('.xm-field2', f));
    const c = inks(g), old = new Map(P.rows.map(r => [r.v.id, r])), list = g.players.filter(v => s.col(v.id) >= 0).sort((a, b) => b[S.stat] * b.play - a[S.stat] * a.play);
    if (P.stat !== S.stat) { P.stat = S.stat; P.at = LEAST[S.stat]; } if (P.g !== g) { P.g = g; P.pin = null; }
    P.rows = list.slice(0, P.all ? 99 : small() ? 7 : 8).map((v, i) => {
      const col = s.col(v.id), all = new Int16Array(s.n), out = Math.round((1 - v.play) * 100) < 2 ? 0 : Math.round((1 - v.play) * 100); // one miss in a hundred is not worth a mark
      for (let q = 0; q < s.n; q++) { const o = q * s.size + col; all[q] = s.a[o] || s.a[o + 1] || s.a[o + 2] || s.a[o + 3] ? s.a[o + k] : -1; } all.sort();
      const first = all.findIndex(x => x >= 0), plays = first < 0 ? all : all.subarray(first), dots = Array.from({ length: 100 }, (_, q) => ({ v: q < out ? -1 : Math.max(0, plays[Math.floor((q - out + .5) * plays.length / (100 - out))]) })), was = old.get(v.id);
      const shape = new Float32Array(260); for (const x of all) if (x >= 0) for (let e = -2; e < 3; e++) if (x + e >= 0) shape[x + e] += [.4, .24, .06][Math.abs(e)] * 100 / s.n * (S.stat === 'pts' ? 1 : 0); if (S.stat !== 'pts') for (const x of all) if (x >= 0) shape[x] += 100 / s.n;
      return { v, all, out, shape, n: s.n, dots, ink: v.t === g.home ? c.home : c.away, i, was, r: v.r[k], mean: v[S.stat] };
    });
    // The axis ends where all but a few of the dots do. Those few stand together in a last column, "50+".
    const every = P.rows.flatMap(r => r.dots.map(d => d.v)).sort((a, b) => a - b), most = Math.max(4, every[Math.floor(every.length * .994)] || 0), by = S.stat === 'pts' ? 5 : 1; P.scale = Math.ceil((most + 1) / by) * by; P.edge = every[every.length - 1] >= P.scale;
    layPlayers(f); cut(f, P.at, true); pin(f, P.pin, false, true); tellPlayers(f, loud);
  }
  function layPlayers(f, sized) {
    const view = P.view, tight = small(), field = $('.xm-field2', f), W = view.w || field.clientWidth; P.tall = tight ? 60 : 68; P.top = 40; const h = P.top + P.rows.length * P.tall + 26; field.style.height = h + 'px';
    P.x0 = tight ? 26 : 204; P.x1 = W - (tight ? 58 : 92); P.unit = (P.x1 - P.x0) / (P.scale + (P.edge ? 2.2 : 0)); P.end = P.x0 + P.scale * P.unit; const strip = P.tall - (tight ? 24 : 14), at = v => P.x0 + (v < P.scale ? v + .5 : P.scale + 1.4) * P.unit;
    // Dots as large as the tallest pile allows, in as few columns per number as that takes, so the piles stand tall.
    const most = Math.max(...P.rows.map(r => { const n = {}; let top = 1; r.dots.forEach(d => { const v = Math.min(d.v, P.scale); if (v >= 0) top = Math.max(top, n[v] = (n[v] || 0) + 1); }); return top; }));
    const fits = range(1, 14, 1).map(w => Math.min(tight ? 8.6 : 10.4, P.unit * (w > 1 ? .9 : .98) / w, strip / Math.ceil(most / w))), wide = P.wide = 1 + fits.findIndex(v => v >= Math.max(...fits) * .84), size = P.size = fits[wide - 1];
    P.rows.forEach((r, i) => {
      r.y = i * P.tall; const n = {}, floor = P.top + r.y + P.tall - 9; let away = 0;
      r.dots.forEach((d, q) => {
        const from = r.was && r.was.dots[q]; let x, y;
        if (d.v < 0) { const a = away++; const step = Math.min(tight ? 5.4 : 7, size + .4), per = tight ? 3 : 4; x = (tight ? 5 : P.x0 - 38) + (a % per) * step; y = floor - Math.floor(a / per) * step; }
        else { const v = Math.min(d.v, P.scale), c = n[v] = (n[v] || 0) + 1, col = (c - 1) % wide; x = at(v) + (col - (wide - 1) / 2) * size; y = floor - Math.floor((c - 1) / wide) * size; }
        d.fx = sized ? x : from ? from.x : x; d.fy = sized ? y : from ? from.y : y - 120 - noise(q + i * 100) * 160; d.fa = sized || from ? 1 : 0; d.tx = x; d.ty = y; d.x = d.fx; d.y = d.fy; d.lit = from ? from.lit : 0; d.wait = noise(q * 7 + i) * .35 + (from ? 0 : i * .03);
      });
    });
    P.k = still || sized ? 1 : 0; view.size(); view.wake();
    const rows = $('.xm-rows', f), have = new Map($$('button', rows).map(b => [b.dataset.p, b]));
    P.rows.forEach(r => { let b = have.get(r.v.id); have.delete(r.v.id); if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.p = r.v.id; b.innerHTML = '<span></span><b></b>'; rows.append(b); } b.style.cssText = `--c:${r.ink};height:${P.tall}px;transform:translateY(${P.top + r.y}px)`; $('span', b).innerHTML = `<em>${tight ? name(r.v.id) : `<i></i>${name(r.v.id)}`}</em><small>${tight ? L(`avg ${r.mean.toFixed(1)}`, `平均 ${r.mean.toFixed(1)}`) : L(`average ${r.mean.toFixed(1)}`, `平均 ${r.mean.toFixed(1)}`)}</small>${r.v.play < .9 ? `<u>${L(`${pct(r.v.play)} to play`, `出场 ${pct(r.v.play)}`)}</u>` : ''}`; r.b = b; }); have.forEach(b => b.remove());
    $('.xm-line', f).style.height = h - 22 + 'px'; placeLine(f);
  }
  const chance = (r, at) => { let lo = 0, hi = r.n; while (lo < hi) { const m = lo + hi >> 1; if (r.all[m] < at) lo = m + 1; else hi = m; } return (r.n - lo) / r.n; };
  function placeLine(f) { const el = $('.xm-line', f); el.style.transform = `translateX(${P.x0 + P.at * P.unit}px)`; $('b', el).textContent = `${P.at}+`; }
  function cut(f, at, force) {
    at = clamp(at, 1, P.scale - 1); if (at === P.at && !force) return; P.at = at; placeLine(f); const el = $('.xm-line', f);
    el.setAttribute('aria-label', L(`At least this many ${STAT[S.stat][0].toLowerCase()}`, `${STAT[S.stat][0]}至少`)); el.setAttribute('aria-valuemin', 1); el.setAttribute('aria-valuemax', P.scale - 1); el.setAttribute('aria-valuenow', at); el.setAttribute('aria-valuetext', L(`${reach(at, S.stat)} or more`, `至少 ${reach(at, S.stat)}`));
    P.rows.forEach(r => { r.p = chance(r, at); $('b', r.b).textContent = pct(r.p); r.b.style.setProperty('--p', r.p); }); tellPlayers(f); P.view.wake();
  }
  const reach = (n, s) => zh ? `${n} ${{ pts: '分', reb: '个篮板', ast: '次助攻', fg3: '个三分' }[s]}` : `${n} ${s === 'fg3' ? 'threes' : { pts: 'points', reb: 'rebounds', ast: 'assists' }[s]}`;
  function tellPlayers(f, loud) {
    const r = P.rows.find(v => v.v.id === P.pin) || P.rows.slice().sort((a, b) => b.p - a.p)[0]; if (!r || r.p == null) return; const who = full(r.v.id);
    const t = L(`${who} has ${reach(P.at, S.stat)} or more in ${pct(r.p)} of games.`, `${who}在 ${pct(r.p)} 的比赛里拿到至少 ${reach(P.at, S.stat)}。`), out = P.rows.some(v => v.out);
    $('.xm-say', f).innerHTML = `<b>${esc(t)}</b> <span>${L('Drag the line. Each dot is one game in a hundred', '左右拖动这条线。一个点是一百场里的一场')}${out ? L(', and a ring is a game he misses.', '，空心圈是他没有出场的比赛。') : L('.', '。')}</span>`; if (loud) say(f, t);
  }
  function pin(f, id, loud, force) {
    P.pin = !force && P.pin === id ? null : id; const r = P.rows.find(v => v.v.id === P.pin); $$('.xm-rows button', f).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === P.pin))); P.view.wake();
    const v = r && r.v, k = STAT[S.stat][1], cell = (a, b) => `<li><b>${b}</b><span>${a}</span></li>`, g = D.games[S.game];
    const out = t => { const of = o => D.status.filter(s => s[0] === t && (o ? s[2] === 'Out' : s[2] !== 'Out' && s[2] !== 'Available')).map(s => name(s[1])).join(L(', ', '、')), a = of(1), b = of(0); return a || b ? `<p><strong>${team(t)}</strong> ${a ? L(`Out: ${a}. `, `缺阵：${a}。`) : ''}${b ? L(`In doubt: ${b}.`, `存疑：${b}。`) : ''}</p>` : ''; };
    $('.xm-pin', f).innerHTML = v ? `<p class="xm-h" style="--c:${r.ink}"><i></i>${name(v.id)}</p><ul class="xm-nums">${cell(L('chance he plays', '出场的可能'), pct(v.play))}${cell(L(`${STAT[S.stat][0].toLowerCase()}, four times in five`, `${STAT[S.stat][0]}，五次有四次`), `${v.r[k][0]}–${v.r[k][1]}`)}${S.stat === 'pts' ? cell(L('leads this game in scoring', '全场得分最高'), pct(v.top)) : ''}${cell(L('double-double', '两双'), pct(v.dd))}${cell(L('triple-double', '三双'), pct(v.td))}</ul>` : `<div class="xm-outs">${out(g.away)}${out(g.home)}</div>`;
    if (loud !== false) tellPlayers(f, loud);
  }
  function drawPlayers2(c, W, H, dt) {
    if (!P.rows.length) return false; if (P.k < 1 && !P.view.wait) P.k = Math.min(1, P.k + dt / 1300); let busy = P.k < 1; const floor = P.top + P.rows.length * P.tall;
    c.font = `11px ${FONT}`; c.textAlign = 'center'; const every = S.stat === 'pts' ? 10 : S.stat === 'fg3' ? 1 : S.stat === 'reb' ? 5 : 2;
    for (let v = 0; v <= P.scale; v += every) { const x = P.x0 + v * P.unit; c.fillStyle = 'rgba(255,255,255,.055)'; c.fillRect(x, P.top - 6, 1, floor - P.top + 6); if (v < P.scale) { c.fillStyle = '#a5abb8'; c.fillText(v, x + P.unit / 2, floor + 14); } }
    if (P.edge) { c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(P.end + P.unit * .3, P.top - 6, P.x1 - P.end - P.unit * .3, floor - P.top + 6); c.fillStyle = '#a5abb8'; c.fillText(`${P.scale}+`, P.x0 + (P.scale + 1.4) * P.unit, floor + 14); }
    if (P.over) { const r = P.rows.find(v => v.v.id === P.over); if (r) { c.fillStyle = 'rgba(255,255,255,.045)'; c.beginPath(); c.roundRect(0, P.top + r.y - 1, W, P.tall, 8); c.fill(); } }
    for (const r of P.rows) {
      const y = P.top + r.y + P.tall - 5, quiet = P.pin && P.pin !== r.v.id ? .35 : 1, x = v => P.x0 + (Math.min(P.scale, v) + .5) * P.unit; c.globalAlpha = quiet;
      c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(P.x0, y, P.x1 - P.x0, 1); if (r.out) { c.fillStyle = '#b4bac6'; const deep = Math.ceil(r.out / (small() ? 3 : 4)); c.textAlign = 'left'; c.fillText(L('out', '缺阵'), small() ? 2 : P.x0 - 42, Math.max(P.top + r.y + (small() ? 30 : 13), y - 9 - deep * Math.min(small() ? 5.4 : 7, P.size + .4))); c.textAlign = 'center'; } c.fillStyle = rgba(r.ink, .75); c.fillRect(x(r.r[0]) - P.unit / 2, y - .5, (Math.min(P.scale, r.r[1]) - r.r[0] + 1) * P.unit, 2); c.fillStyle = CREAM; c.fillRect(x(r.mean) - 1, y - 3, 2, 7);
      // Behind the dots, the shape of all 3,000 games to the same height, brighter past the line.
      const grow = ease(clamp(P.k * 1.6 - .6, 0, 1)), hill = () => { c.beginPath(); c.moveTo(P.x0, y - 3); for (let v = 0; v < P.scale; v++) c.lineTo(P.x0 + (v + .5) * P.unit, y - 3 - r.shape[v] * P.size / P.wide * grow); c.lineTo(P.end, y - 3); c.closePath(); c.fill(); }, cutAt = P.x0 + P.at * P.unit;
      for (const [from, to, a] of [[P.x0, cutAt, .1], [cutAt, P.end, .3]]) { c.save(); c.beginPath(); c.rect(from, y - P.tall, to - from, P.tall); c.clip(); const g = c.createLinearGradient(0, y - P.tall * .8, 0, y); g.addColorStop(0, rgba(r.ink, a)); g.addColorStop(1, rgba(r.ink, a * .25)); c.fillStyle = g; hill(); c.restore(); }
      const halo = glow(r.ink), light = rgb(r.ink), soft = (light[0] * .3 + light[1] * .59 + light[2] * .11) > 165 ? .3 : .55, big = P.size * 2.9; // pale colours need less glow
      for (const d of r.dots) {
        const k = ease(clamp((P.k - d.wait * .6) / .6, 0, 1)); d.x = mix(d.fx, d.tx, k); d.y = mix(d.fy, d.ty, k); const want = d.v >= P.at ? 1 : 0; if (d.lit !== want) { d.lit = still ? want : clamp(d.lit + (want ? dt / 140 : -dt / 260), 0, 1); busy = true; }
        const a = quiet * mix(d.fa, 1, k); if (a < .02) continue; c.globalAlpha = a;
        if (d.v < 0) { c.strokeStyle = '#a9afbc'; c.lineWidth = small() ? 1.1 : 1.5; c.beginPath(); c.arc(d.x, d.y, Math.min(small() ? 5 : 6.6, P.size) * .38, 0, 7); c.stroke(); continue; }
        if (d.lit < 1) { c.fillStyle = rgba(r.ink, .34 * (1 - d.lit) + .1); c.beginPath(); c.arc(d.x, d.y, P.size * .4, 0, 7); c.fill(); }
        if (d.lit > 0) { c.globalAlpha = a * d.lit * soft; c.globalCompositeOperation = 'lighter'; c.drawImage(halo, d.x - big / 2, d.y - big / 2, big, big); c.globalCompositeOperation = 'source-over'; c.fillStyle = r.ink; c.beginPath(); c.arc(d.x, d.y, P.size * .42, 0, 7); c.fill(); }
      }
    }
    c.globalAlpha = 1; return busy && !P.view.wait;
  }

  // ------------------------------------------------------------------ 3. ask your own question: a full house of games
  const KIND = { win: L('winner', '胜者'), player: L('a player', '球员'), total: L('total points', '总分'), margin: L('margin', '分差'), ot: L('overtime', '加时') };
  let conds = [];
  const range = (a, b, d) => Array.from({ length: Math.floor((b - a) / d) + 1 }, (_, i) => a + i * d);
  const select = (f, now, items, label) => `<select data-f="${f}" aria-label="${label}">${items.map(([v, t]) => `<option value="${v}"${String(v) === String(now) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const bestOf = g => g.players.filter(p => [...g.keep[0], ...g.keep[1]].includes(p.id)).sort((a, b) => b.pts * b.play - a.pts * a.play);
  function starter(i) { const b = bestOf(D.games[i])[0]; return [{ k: 'win', v: b.t }, { k: 'player', p: b.id, s: 'pts', n: Math.max(10, Math.round(b.pts / 5) * 5) }]; }
  // A few questions to begin with, made from whoever is playing in this game.
  function ideas(g) {
    const b = bestOf(g), one = b[0], two = b.find(p => p.t !== one.t) || b[1], td = b.slice().sort((x, y) => y.td - x.td)[0], n = p => Math.max(10, Math.round(p.pts / 5) * 5), p = (v, s, k) => ({ k: 'player', p: v.id, s, n: k });
    return [[L(`${last(one.id)} ${n(one)}+ and a loss`, `${last(one.id)} ${n(one)}+ 却输球`), [p(one, 'pts', n(one)), { k: 'win', v: one.t === g.home ? g.away : g.home }]], [L(`${last(one.id)} and ${last(two.id)} both ${n(two)}+`, `${last(one.id)}和${last(two.id)}都 ${n(two)}+`), [p(one, 'pts', n(two)), p(two, 'pts', n(two))]],
      td.td >= .01 ? [L(`${last(td.id)} triple-double`, `${last(td.id)}三双`), [p(td, 'pts', 10), p(td, 'reb', 10), p(td, 'ast', 10)]] : [L('Overtime', '打进加时'), [{ k: 'ot' }]], [L('Close and high-scoring', '胶着又高分'), [{ k: 'margin', d: '<', n: 5 }, { k: 'total', d: '>', n: Math.ceil((g.total + 8) / 5) * 5 }]]];
  }
  function condition(c, g) {
    if (c.k === 'win') return select('v', c.v, [g.away, g.home].map(t => [t, team(t)]), KIND.win) + L('win', '赢球');
    if (c.k === 'player') { const ps = [...g.keep[1], ...g.keep[0]], gone = !ps.includes(c.p); return select('p', c.p, [...(gone ? [[c.p, L(`${name(c.p)} (not playing)`, `${name(c.p)}（不出场）`)]] : []), ...ps.map(p => [p, name(p)])], KIND.player) + `<span class="gets">${L('gets', '至少')}</span>` + select('n', c.n, range(1, c.s === 'pts' ? 60 : 25, 1).map(v => [v, L(`${v}+`, v)]), L('at least', '至少')) + select('s', c.s, Object.entries(STAT).map(([a, v]) => [a, v[0].toLowerCase()]), L('statistic', '数据')); }
    if (c.k === 'total') return L('both teams score', '两队合计') + select('d', c.d, [['>', L('more than', '超过')], ['<', L('fewer than', '少于')]], KIND.total) + select('n', c.n, range(170, 280, 5).map(v => [v, v]), KIND.total);
    if (c.k === 'margin') return L('decided by', '分差') + select('d', c.d, [['<', L('at most', '不超过')], ['>', L('at least', '至少')]], KIND.margin) + select('n', c.n, range(1, 40, 1).map(v => [v, v]), KIND.margin);
    return L('it goes to overtime', '打进加时');
  }
  function test(c, s, o) {
    const a = s.a, h = a[o + 1], w = a[o + 2];
    if (c.k === 'win') return (h > w) === (c.v === s.g.home);
    if (c.k === 'total') return c.d === '>' ? h + w > c.n : h + w < c.n;
    if (c.k === 'margin') return c.d === '<' ? Math.abs(h - w) <= c.n : Math.abs(h - w) >= c.n;
    if (c.k === 'ot') return a[o] > 0;
    const j = s.col(c.p); return j >= 0 && a[o + j + STAT[c.s][1]] >= c.n;
  }

  // The seats. Row by row round the bowl, numbered clockwise from the far end, so that the first 30% of seats is a slice of 30%.
  const B = { n: 0, seat: null, k: 1, yaw: 0, apart: null, pick: -1 }, ROWS = 17;
  function buildBowl(n) {
    const rows = Array.from({ length: ROWS }, (_, r) => tier(r)), sum = rows.reduce((a, b) => a + b); let left = n; const seats = [];
    rows.forEach((r, i) => { const m = i === ROWS - 1 ? left : Math.round(n * r / sum); left -= m; for (let k = 0; k < m; k++) seats.push([aisle((k + .5) / m), i]); });
    seats.sort((a, b) => a[0] - b[0] || a[1] - b[1]); B.seats = seats; B.n = n; B.at = Float32Array.from(seats, s => s[0]); B.row = Float32Array.from(seats, s => s[1]); B.fromAt = B.at.slice(); B.fromRow = B.row.slice(); B.seat = Uint16Array.from(seats, (_, i) => i); B.lit = new Float32Array(n); B.on = new Uint8Array(n); B.x = new Float32Array(n); B.y = new Float32Array(n);
    B.seat = Uint16Array.from({ length: n }, (_, i) => i).sort((a, b) => noise(a) - noise(b)); for (let i = 0; i < n; i++) { B.at[i] = B.fromAt[i] = seats[B.seat[i]][0]; B.row[i] = B.fromRow[i] = seats[B.seat[i]][1]; }
  }
  // Two walkways between the tiers and twelve aisles. The aisles take the same share of every twelfth, so a slice still reads true.
  const step = v => v < 0 ? 0 : v > 1 ? 1 : v, tier = row => .5 + (row + step(row - 5) * .9 + step(row - 11) * .9) * .5 / (ROWS + .8), aisle = at => { const v = at * 12, k = Math.floor(v); return (k + .5 + (v - k - .5) * .93) / 12; };
  function bowlPoint(at, row, W, H) { // a seat, on screen; the camera looks down from the near side
    const t = at * 6.28318 + B.yaw, r = tier(row), x = Math.sin(t) * r, z = -Math.cos(t) * r * .8, y = row / (ROWS - 1) * .16, p = 1 / (1 - z * .17), u = B.u; return [W / 2 + x * u * p, B.cy + (z * B.tilt - y * .62) * u * p, p];
  }
  function makeAsk(f) {
    f.dataset.made = 1;
    body(f).innerHTML = `<div class="xm-stage">${pickGames()}<div class="xm-q"><p class="xm-h">${L('In how many games do all of these happen?', '下面这些同时发生的比赛有多少场？')}</p><div class="xm-conds"></div><div class="xm-adds" data-add>${Object.entries(KIND).map(([k, t]) => `<button type="button" class="xm-chip" data-k="${k}">+ ${t}</button>`).join('')}</div><div class="xm-ideas"></div></div>
      <div class="xm-ask"><div class="xm-bowl"><div class="xm-count"><b></b><span></span></div><span class="xm-apart" hidden></span><div class="xm-tip" hidden></div></div><p class="xm-say"></p><div class="xm-box"></div></div></div>`;
    const bowl = $('.xm-bowl', f); B.view = stage(bowl, L('3,000 simulated games as seats round a basketball floor. The lit ones meet every condition.', '3,000 场模拟比赛，像球场四周的座位。亮着的满足全部条件。'), drawBowl); B.f = f; B.view.wait = true; whenSeen(bowl, () => { B.view.wait = false; B.view.wake(); });
    B.view.onSize = () => { const v = B.view, tall = v.w < 560; B.tilt = tall ? .84 : .74; B.u = Math.min((v.w - 16) / 2.16, v.h / (tall ? 1.9 : 1.55)); B.cy = v.h * .5 + B.u * .05; if (B.f) placeApart(); };
    B.view.onSize();
    let down = null; const near = (e, reach) => { const r = bowl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, d = reach; for (let i = 0; i < B.n; i++) { const q = Math.hypot(B.x[i] - x, B.y[i] - y) + (B.on[i] ? 0 : 3); if (q < d) { d = q; best = i; } } return best; };
    const tip = i => { const t = $('.xm-tip', bowl); B.pick = i; B.view.wake(); if (i < 0 || !B.sims) { t.hidden = true; return; } const r = game(B.sims, i), g = B.sims.g; t.textContent = `${team(g.away)} ${r.away}, ${team(g.home)} ${r.home}`; t.hidden = false; const w = t.offsetWidth; t.style.transform = `translate(${clamp(B.x[i] - w / 2, 4, B.view.w - w - 4)}px,${Math.max(2, B.y[i] - 38)}px)`; };
    bowl.addEventListener('pointerdown', e => { down = { x: e.clientX, moved: 0 }; });
    bowl.addEventListener('pointermove', e => { if (down) { const dx = e.clientX - down.x; down.moved += Math.abs(dx); down.x = e.clientX; if (down.moved > 6) { bowl.setPointerCapture(e.pointerId); B.held = true; B.yaw += dx * .005; tip(-1); placeApart(); B.view.wake(); } } else if (e.pointerType === 'mouse') tip(near(e, 9)); });
    const up = e => { if (down && down.moved <= 6 && e.type === 'pointerup') { const i = near(e, e.pointerType === 'mouse' ? 9 : 24); tip(i); if (i >= 0) box(f, i, true); } down = null; B.held = false; B.view.wake(); }; ['pointerup', 'pointercancel'].forEach(k => bowl.addEventListener(k, up)); bowl.addEventListener('pointerleave', () => { if (!down) tip(-1); });
    f.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('another' in b.dataset) { const on = []; for (let i = 0; i < B.n; i++) if (B.on[i]) on.push(i); const now = on.indexOf(B.open); if (on.length) box(f, on[(now + 1 + Math.floor(Math.random() * Math.max(1, on.length - 1))) % on.length], true); } else if (b.dataset.idea) { conds = JSON.parse(b.dataset.idea); drawAsk(f); } });
  }
  function drawAsk(f) {
    if (!f.dataset.made) makeAsk(f); const g = D.games[S.game]; press($('.xm-strip', f), S.game);
    if (f.dataset.g !== String(S.game)) { conds = f.next || starter(S.game); f.next = null; f.dataset.g = S.game; $('.xm-ideas', f).innerHTML = `<span>${L('Or try', '或者试试')}</span>` + ideas(g).map(([t, q]) => `<button type="button" class="xm-chip idea" data-idea="${esc(JSON.stringify(q))}">${t}</button>`).join(''); }
    $('.xm-conds', f).innerHTML = conds.map((c, i) => `<div class="xm-cond ${c.k}" data-i="${i}">${i ? `<em>${L('and', '并且')}</em>` : ''}${condition(c, g)}<button type="button" class="drop" aria-label="${L('Remove this condition', '去掉这个条件')}">×</button></div>`).join('') || `<p class="none">${L('Nothing yet. Add a condition below.', '还没有条件。在下面加一个。')}</p>`;
    $$('[data-add] button', f).forEach(b => { b.disabled = conds.length >= 5 || (b.dataset.k !== 'player' && b.dataset.k !== 'total' && conds.some(c => c.k === b.dataset.k)); }); answer(f);
  }
  let turn = 0;
  async function answer(f) {
    const g = D.games[S.game], my = ++turn; let s; try { s = await sims(g); } catch (e) { if (my === turn) { trouble($('.xm-bowl', f), () => answer(f)); $('.xm-say', f).textContent = ''; $('.xm-box', f).hidden = true; $('.xm-count', f).hidden = true; } return; } if (my !== turn) return; mended($('.xm-bowl', f)); $('.xm-box', f).hidden = $('.xm-count', f).hidden = false;
    if (B.n !== s.n) buildBowl(s.n); const n = s.n, one = conds.map(() => 0), on = B.on; let both = 0; B.sims = s;
    for (let i = 0; i < n; i++) { let ok = conds.length > 0; conds.forEach((c, j) => { if (test(c, s, i * s.size)) one[j]++; else ok = false; }); on[i] = ok ? 1 : 0; if (ok) both++; }
    const p = both / n, apart = one.reduce((x, v) => x * v / n, 1), much = p > 0 && apart > 0 ? p / apart : 1; B.apart = conds.length > 1 && p >= .004 ? apart : null; B.p = p; B.both = both; const luck = Math.sqrt(Math.max(apart * (1 - apart), 1e-6) / n), sure = Math.abs(p - apart) > 2 * luck; // more than counting alone explains
    // Everyone keeps their order as far as possible: lit games take the first seats, the rest fill the others.
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => on[b] - on[a] || B.seat[a] - B.seat[b]);
    order.forEach((i, k) => { const now = B.k >= 1 ? 1 : flight(i); B.fromAt[i] = mix(B.fromAt[i], B.at[i], now); B.fromRow[i] = mix(B.fromRow[i], B.row[i], now); B.seat[i] = k; B.at[i] = B.seats[k][0]; B.row[i] = B.seats[k][1]; });
    B.k = still ? 1 : 0; B.pick = -1; B.view.wake();
    const ap = B.apartText = pct(apart, p < .1 ? 1 : 0), tie = B.apart == null ? '' : much > .93 && much < 1.07 ? L(' These things hardly affect each other.', '这几件事几乎互不影响。') : !sure ? L(` If they had nothing to do with one another it would be ${ap}. A gap that small could be luck in ${num(n)} games.`, `如果这几件事毫无关系，会是 ${ap}。只有 ${num(n)} 场，这点差距可能只是运气。`)
      : much > 1 ? L(` These things help each other: if they had nothing to do with one another it would be ${ap}.`, `这几件事会互相促进：如果毫无关系，只有 ${ap}。`) : L(` These things get in each other’s way: if they had nothing to do with one another it would be ${ap}.`, `这几件事会互相妨碍：如果毫无关系，会有 ${ap}。`);
    const t = conds.length ? L(`${num(both)} of ${num(n)} simulated games.`, `${num(n)} 场模拟中有 ${num(both)} 场。`) + tie : L('Add a condition to ask a question.', '加一个条件，就能提问。'); const absent = [...new Set(conds.filter(c => c.k === 'player' && s.col(c.p) < 0).map(c => full(c.p)))].map(v => L(` ${v} is not expected to play, so he has no games here.`, `${v}预计不出场，所以这里没有他的比赛。`)).join(''); $('.xm-say', f).textContent = t + absent; say(f, (conds.length ? `${pct(p, p < .1 ? 1 : 0)}. ${t}` : t) + absent);
    placeApart(); tally(); box(f, on.indexOf(1));
  }
  const flight = i => ease(clamp((B.k - .22 - noise(i) * .22) / .5, 0, 1));
  // The answer is right from the first moment. Only the seats take their time.
  function tally() {
    const el = $('.xm-count', B.f), t = conds.length ? pct(B.p, B.p && B.p < .1 ? 1 : 0) : '?', b = $('b', el), fresh = b.textContent !== t; b.textContent = t; $('span', el).textContent = conds.length ? L(`${num(B.both)} of ${num(B.n)}`, `${num(B.n)} 场里 ${num(B.both)} 场`) : '';
    if (fresh && !still && b.animate) b.animate([{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  // The comparison is written in the corner nearest its line, where there are no seats.
  function placeApart() {
    const el = $('.xm-apart', B.f), v = B.view; el.hidden = B.apart == null || !v.w; B.tag = null; if (el.hidden) return; el.textContent = L(`${B.apartText} if unrelated`, `无关时 ${B.apartText}`);
    const [x, y] = bowlPoint(B.apart, ROWS + .4, v.w, v.h), w = el.offsetWidth, right = x > v.w / 2, low = y > B.cy, room = v.w / 2 - B.u * 1.02 - w > 34 && Math.abs(y - B.cy) < B.u * .55, edge = Math.max(6, v.w / 2 - B.u - 70), X = right ? v.w - w - edge : edge, Y = low ? Math.min(v.h - 28, B.cy + B.u * B.tilt * .98 - 16) : Math.max(4, B.cy - B.u * B.tilt * .98 - 4);
    if (room) { el.style.transform = `translate(${right ? x + 16 : x - 16 - w}px,${y - 12}px)`; B.tag = [right ? x + 16 : x - 16, y]; return; } // beside the bowl where it fits
    el.style.transform = `translate(${X}px,${Y}px)`; B.tag = [right ? X + w * .72 : X + w * .28, low ? Y : Y + 24];
  }
  function drawBowl(c, W, H, dt) {
    if (!B.n) return false; let busy = false; if (B.k < 1 && !B.view.wait) { B.k = Math.min(1, B.k + dt / 1900); busy = B.k < 1; } if (!B.held && Math.abs(B.yaw) > .001) { B.yaw = still ? 0 : Math.atan2(Math.sin(B.yaw), Math.cos(B.yaw)) * Math.pow(.996, dt); busy = true; placeApart(); } else if (!B.held && B.yaw) { B.yaw = 0; placeApart(); busy = true; }
    // The floor in the middle.
    const spot = (x, z) => { const cs = Math.cos(B.yaw), sn = Math.sin(B.yaw), X = x * cs - z * sn, Z = x * sn + z * cs, p = 1 / (1 - Z * .17); return [W / 2 + X * B.u * p, B.cy + Z * B.tilt * B.u * p]; }, path = pts => { c.beginPath(); pts.forEach((q, i) => { const s = spot(...q); c[i ? 'lineTo' : 'moveTo'](...s); }); }, ring = (x, r, a, b) => range(0, 24, 1).map(i => [x + Math.cos(mix(a, b, i / 24)) * r, Math.sin(mix(a, b, i / 24)) * r]);
    const pool = c.createRadialGradient(W / 2, B.cy, 0, W / 2, B.cy, B.u * .6); pool.addColorStop(0, `rgba(255,196,107,${(.12 + .3 * Math.sqrt(B.p || 0)).toFixed(3)})`); pool.addColorStop(1, 'rgba(255,196,107,0)'); c.fillStyle = pool; c.fillRect(0, 0, W, H);
    const lx = .36, lz = .19; path([[-lx, -lz], [lx, -lz], [lx, lz], [-lx, lz]]); c.closePath(); c.save(); c.clip(); const wood = c.createLinearGradient(0, B.cy - B.u * .2, 0, B.cy + B.u * .2); wood.addColorStop(0, '#6b4a2a'); wood.addColorStop(1, '#4a321c'); c.fillStyle = wood; c.fillRect(0, 0, W, H); c.restore(); c.strokeStyle = 'rgba(255,240,214,.34)'; c.lineWidth = 1; c.stroke(); path([[0, -lz], [0, lz]]); c.stroke(); path(ring(0, .048, 0, 6.3)); c.stroke(); for (const s of [-1, 1]) { path([[s * lx, -.06], [s * .215, -.06], [s * .215, .06], [s * lx, .06]]); c.stroke(); path(ring(s * .32, .18, s > 0 ? 1.92 : -1.22, s > 0 ? 4.36 : 1.22)); c.stroke(); }
    // Quarter marks on the rim, so the slice can be read like a clock.
    c.fillStyle = '#a5abb8'; c.font = `11px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const q of [0, .25, .5, .75]) { const a = bowlPoint(q, ROWS - .2, W, H), b = bowlPoint(q, ROWS + .5, W, H); c.strokeStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    const dot = clamp(B.u * .0105, 1.5, 4), halo = glow(GOLD); const hot = [], shade = ['#66728f', '#56617c', '#465069'], dim = [[], [], []]; // the front tier catches the most light
    for (let i = 0; i < B.n; i++) {
      const e = B.k >= 1 ? 1 : flight(i), a = mix(B.fromAt[i], B.at[i], e), r = mix(B.fromRow[i], B.row[i], e), q = bowlPoint(a, r, W, H), up = e > 0 && e < 1 ? Math.sin(Math.PI * e) * B.u * (B.on[i] ? .16 : .04) : 0; B.x[i] = q[0]; B.y[i] = q[1] - up;
      const want = B.on[i], start = B.view.wait ? 9 : noise(i + 77) * .2; if (B.lit[i] !== want && B.k >= start) { B.lit[i] = still ? want : clamp(B.lit[i] + (want ? dt : -dt) / 260, 0, 1); busy = true; } if (B.lit[i] > 0) hot.push(i); if (B.lit[i] < 1) dim[r < 5.5 ? 0 : r < 11.5 ? 1 : 2].push(B.x[i], B.y[i], dot * q[2]);
    }
    dim.forEach((v, k) => { c.fillStyle = shade[k]; for (let i = 0; i < v.length; i += 3) c.fillRect(v[i] - v[i + 2] / 2, v[i + 1] - v[i + 2] / 2, v[i + 2], v[i + 2]); });
    c.globalCompositeOperation = 'lighter'; const s = dot * 5; for (const i of hot) { if (Math.round(B.row[i]) % 2) continue; c.globalAlpha = B.lit[i] * .72; c.drawImage(halo, B.x[i] - s / 2, B.y[i] - s / 2, s, s); } c.globalCompositeOperation = 'source-over';
    for (const i of hot) { const r = B.row[i]; c.globalAlpha = B.lit[i]; c.fillStyle = r < 5.5 ? '#fff1cf' : r < 11.5 ? '#ffe0a6' : '#f5c983'; c.fillRect(B.x[i] - dot * .5, B.y[i] - dot * .5, dot, dot); } c.globalAlpha = 1;
    if (B.apart != null) { const a = bowlPoint(B.apart, -1, W, H), b = bowlPoint(B.apart, ROWS + .4, W, H); const way = () => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); if (B.tag) c.lineTo(...B.tag); c.stroke(); }; c.lineJoin = 'round'; c.strokeStyle = '#090a0e'; c.lineWidth = 5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; way(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    for (const i of [B.open, B.pick]) if (i >= 0 && i != null) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(B.x[i], B.y[i], dot * 2.1, 0, 7); c.stroke(); }
    return busy && !B.view.wait;
  }
  function box(f, i, loud) { // the box score of one game
    B.open = i; const el = $('.xm-box', f); if (B.view) B.view.wake(); if (i < 0) { el.innerHTML = conds.length ? `<p class="none">${L('None of the 3,000 games did this. It can still happen, only rarely.', '3,000 场里一场都没有。不是不可能，只是很少见。')}</p>` : ''; return; }
    const g = B.sims.g, r = game(B.sims, i), used = new Set(conds.filter(c => c.k === 'player').map(c => c.p)), c = inks(g), rows = r.lines.filter((v, k) => k < (small() ? 4 : 7) || used.has(v.p)).slice(0, 9);
    el.innerHTML = `<div class="top"><p class="xm-h">${B.on[i] ? L('One of these games', '其中一场') : L('A game that doesn’t fit', '不符合的一场')}</p><button type="button" class="xm-btn" data-another>${L('Another', '换一场')}</button></div>${score(g, r)}${r.ot ? `<p class="ot">${L(r.ot > 1 ? `${r.ot} overtimes` : 'overtime', r.ot > 1 ? `${r.ot} 个加时` : '加时')}</p>` : ''}<table><thead><tr><td></td><th>${L('pts', '分')}</th><th>${L('reb', '板')}</th><th>${L('ast', '助')}</th><th>${L('3s', '三分')}</th></tr></thead><tbody>${rows.map(v => `<tr class="${used.has(v.p) ? 'hit' : ''}" style="--c:${v.home ? c.home : c.away}"><td><i></i>${last(v.p)}</td><td>${v.pts}</td><td>${v.reb}</td><td>${v.ast}</td><td>${v.fg3}</td></tr>`).join('')}</tbody></table>`;
    if (loud) tellGame(f, g, r);
  }

  // ------------------------------------------------------------------ 4. take a star off the floor
  const W4 = { g: null, out: null, at: .5, to: .5, wait: 0, side: new Uint8Array(100), flash: new Float32Array(100), tokens: new Map() };
  const SPOTS = [[.79, .52], [.52, .1], [.52, .9], [.17, .3], [.17, .74], [.88, .9], [.88, .1]]; // out from the baseline, and across the floor
  function floorAt(x, z, W) { const G = W4.box, k = 1 / (1 - z * .0062); return [G.x + x * k * G.k, G.y + z * k * G.k * G.tilt]; }
  function makeWhat(f) {
    f.dataset.made = 1; body(f).innerHTML = `<div class="xm-stage">${pickGames()}<p class="xm-say big"></p><div class="xm-floor"><div class="xm-side a"></div><div class="xm-side h"></div><div class="xm-tokens"></div></div></div>`;
    const floor = $('.xm-floor', f); W4.view = stage(floor, L('A hundred lamps split between the two teams by their chance to win, over a basketball floor with the main players on it.', '一百盏灯按两队的胜率分开，下面是站着主要球员的球场。'), drawFloor); W4.f = f; W4.view.onSize = () => { if (W4.g) placeTokens(f); };
    $('.xm-tokens', f).addEventListener('click', e => { const b = e.target.closest('button'); if (b) sit(f, W4.out === b.dataset.p ? null : b.dataset.p); });
    f.addEventListener('keydown', e => { if (e.key === 'Escape' && W4.out) sit(f, null); });
  }
  function drawWhat(f) {
    if (!f.dataset.made) makeWhat(f); const g = D.games[S.game], c = inks(g); press($('.xm-strip', f), S.game); f.style.setProperty('--a', c.away); f.style.setProperty('--h', c.home);
    const fresh = W4.g !== g; W4.g = g; const swing = v => whole(v.inn[0], v.t === g.home) - whole(v.out[0], v.t === g.home); // as a reader would subtract the two chances shown
    if (fresh) {
      W4.what = new Map(g.what.slice().sort((a, b) => Math.abs(swing(b)) - Math.abs(swing(a))).map(v => [v.id, v])); W4.swing = swing; W4.spot = new Map();
      for (const t of [g.away, g.home]) { const ps = g.players.filter(p => p.t === t).sort((a, b) => b.min * b.play - a.min * a.play), stars = [...W4.what.values()].filter(v => v.t === t).map(v => v.id), five = [...stars, ...ps.map(p => p.id).filter(p => !stars.includes(p))].slice(0, Math.max(5, Math.min(7, stars.length))); five.forEach((p, i) => W4.spot.set(p, [t === g.home ? 1 : -1, SPOTS[i]])); }
      const box = $('.xm-tokens', f); box.innerHTML = ''; W4.tokens = new Map(); for (const p of W4.spot.keys()) token(box, p);
      W4.at = W4.to; W4.new = true; sit(f, f.next4 && W4.what.has(f.next4) ? f.next4 : null, true); f.next4 = null;
    } else if (f.next4) { sit(f, W4.what.has(f.next4) ? f.next4 : null); f.next4 = null; }
  }
  function token(box, p) {
    const g = W4.g, v = W4.what.get(p), t = (g.players.find(q => q.id === p) || {}).t || (g.keep[0].includes(p) ? g.home : g.away), el = document.createElement(v ? 'button' : 'span'); if (v) { el.type = 'button'; el.dataset.p = p; }
    const s = v ? W4.swing(v) : 0; el.className = `xm-token ${t === g.home ? 'h' : 'a'}${v ? ' star' : ''}`; const d = v ? (small() || innerHeight < 500 ? 32 : 38) + Math.min(16, Math.abs(s)) : 18; el.style.setProperty('--d', d + 'px');
    el.innerHTML = `<b>${v ? (s > 0 ? '−' + s : s < 0 ? '+' + -s : '0') : ''}</b><span>${last(p)}</span><em></em>`; if (v) el.setAttribute('aria-label', L(`${full(p)}: without him ${team(t)} ${s >= 0 ? 'lose' : 'gain'} ${Math.abs(s)} points of win chance`, `${full(p)}：他不打，${team(t)}的胜率${s >= 0 ? '降' : '升'} ${Math.abs(s)} 个百分点`));
    box.append(el); W4.tokens.set(p, { el, t, v, d }); return W4.tokens.get(p);
  }
  function sit(f, p, quiet) {
    const g = W4.g, v = p && W4.what.get(p), box = $('.xm-tokens', f); W4.out = v ? p : null; W4.mates = new Map((v ? v.mates : []).filter(m => m[1] >= .3)); W4.from = v ? v.inn[0] : g.p; W4.to = v ? v.out[0] : g.p; W4.wait = quiet ? 0 : v ? 480 : 200; if (still) W4.at = W4.to;
    for (const m of W4.mates.keys()) if (!W4.tokens.has(m)) token(box, m).guest = true;
    for (const [q, t] of [...W4.tokens]) if (t.guest && !W4.mates.has(q)) { W4.tokens.delete(q); t.el.classList.add('gone'); setTimeout(() => t.el.remove(), still ? 0 : 350); }
    placeTokens(f); W4.view.wake(); const side = v && v.t === g.home, a = v && whole(v.inn[0], side), b = v && whole(v.out[0], side), pick = [...W4.mates].slice(0, 3), play = v && (g.players.find(q => q.id === p) || {}).play;
    const sum = v && (a === b ? L('No change to speak of.', '几乎没有变化。') : L(`${Math.abs(a - b)} point${Math.abs(a - b) > 1 ? 's' : ''} ${a > b ? 'less' : 'more'}.`, `${a > b ? '少' : '多'}了 ${Math.abs(a - b)} 个百分点。`));
    const t = v ? L(`The ${team(v.t)} win ${a}% with ${full(p)} and ${b}% without him: ${sum.charAt(0).toLowerCase() + sum.slice(1)}`, `有${full(p)}，${team(v.t)}的胜率是 ${a}%；没有他，是 ${b}%，${sum}`) : W4.what.size ? L('Tap a big disc to send that player to the bench.', '点一个大圆，让这名球员坐到场下。') : L('Nobody in this game was tried on the bench.', '这场比赛没有试过让谁下场。');
    const more = v ? (play < .9 ? L(`The ${a}% is if he plays for certain. He is ${pct(play)} to play, so the forecast above says ${whole(g.p, side)}%. `, `${a}% 是他确定出场时的数。他出场的可能是 ${pct(play)}，所以前面的预测是 ${whole(g.p, side)}%。`) : '') + (pick.length ? L(`Picking up the most points: ${pick.map(m => `${full(m[0])} +${m[1]}`).join(', ')}.`, `多得分最多的队友：${pick.map(m => `${full(m[0])} +${m[1]}`).join('，')}。`) : '') : (W4.what.size ? L('The number on it is what his team’s win chance would lose or gain.', '圆里的数字，是他的球队胜率会降多少或升多少。') : '');
    $('.xm-say', f).innerHTML = `<b>${esc(t)}</b> <span>${esc(more)}</span>`; if (!quiet) say(f, `${t} ${more}`);
  }
  // The lamps stand above the court, or beside it where the screen is low and wide.
  function placeTokens(f) {
    const W = W4.view.w, H = W4.view.h; if (!W) return; const beside = H < 340 && W > 560, tight = W < 560, bench = beside ? 68 : 84, room = beside ? W * .58 : W - (tight ? 4 : 40), k = Math.min(room / (94 * 1.2), 7.6), tilt = beside ? .86 : tight ? 1.24 : .6, deep = 25 * k * tilt, floor = H - bench - (beside ? 6 : 10);
    const G = W4.box = { k, tilt, x: beside ? W * .69 : W / 2, y: floor - deep * 1.184, bench, left: beside ? W * .4 : 0 }; G.top = G.y - deep * .866;
    if (beside) { G.arc = W * .195; G.R = Math.min(W * .175, H - 90); G.cy = H * .5 + G.R * .42; G.flat = 1; } else { G.arc = W / 2; G.R = Math.min(W * .44, (G.top - 30) * 1.16, 330); G.cy = G.top - 12; G.flat = clamp((G.top - 34) / G.R, .5, 1); }
    let left = G.left + 14, right = W - 14; for (const [p, t] of W4.tokens) {
      const spot = W4.spot.get(p), home = t.t === W4.g.home, sits = !spot || W4.out === p, plus = W4.mates.get(p), d = W4.out === p ? 34 : t.d; let x, y; $('em', t.el).textContent = plus != null ? `+${plus}` : '';
      if (sits) { const w = Math.max(d, $('span', t.el).offsetWidth, plus != null ? 100 : 0); x = home ? right - w / 2 : left + w / 2; if (home) right -= w + 12; else left += w + 12; y = H - bench + (beside ? 30 : 42); } else { const [s, [u, v]] = spot; [x, y] = floorAt(s * (47 - u * 44), (v - .5) * 42, W); }
      t.el.style.transform = `translate(${x}px,${y - d / 2}px)`; t.el.classList.toggle('up', plus != null); t.el.classList.toggle('out', W4.out === p); if (t.v) t.el.setAttribute('aria-pressed', String(W4.out === p));
    }
  }
  function drawFloor(c, W, H, dt) {
    const g = W4.g, G = W4.box; if (!g || !G) return false; const ink = inks(g); let busy = false;
    // First the player walks to the bench, then the lamps change hands one after another.
    if (W4.at !== W4.to) { busy = true; if (W4.wait > 0) W4.wait -= dt; else { const d = W4.to - W4.at, by = dt * Math.max(.01 / 45, Math.abs(W4.to - W4.from) / 900); W4.at = Math.abs(d) <= by ? W4.to : W4.at + Math.sign(d) * by; } }
    // Floor, lit from above, and from each side as strongly as that side's chance.
    const P4 = (x, z) => floorAt(x, z, W), path = pts => { c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...P4(...q))); }, ring = (x, r, a, b) => range(0, 28, 1).map(i => [x + Math.cos(mix(a, b, i / 28)) * r, Math.sin(mix(a, b, i / 28)) * r]);
    path([[-47, -25], [47, -25], [47, 25], [-47, 25]]); c.closePath(); c.save(); c.clip(); const wood = c.createRadialGradient(G.x, G.y, 0, G.x, G.y, 52 * G.k); wood.addColorStop(0, '#8a633b'); wood.addColorStop(1, '#4d3620'); c.fillStyle = wood; c.fillRect(0, 0, W, H);
    for (let z = -25, row = 0; z < 25; z += 2, row++) { c.fillStyle = noise(row + 3) > .5 ? `rgba(255,214,150,${(noise(row) * .1).toFixed(3)})` : `rgba(40,20,6,${(noise(row) * .22).toFixed(3)})`; path([[-47, z], [47, z], [47, z + 2], [-47, z + 2]]); c.fill(); }
    for (const [s, v, col] of [[-1, 1 - W4.at, ink.away], [1, W4.at, ink.home]]) { path([[s * 47, -8], [s * 28, -8], [s * 28, 8], [s * 47, 8]]); c.fillStyle = rgba(col, .26); c.fill(); const q = P4(s * 26, 0), l = c.createRadialGradient(...q, 0, ...q, 44 * G.k); l.addColorStop(0, rgba(col, .08 + .42 * v * v)); l.addColorStop(1, rgba(col, 0)); c.fillStyle = l; c.fillRect(0, 0, W, H); } c.restore();
    c.strokeStyle = 'rgba(255,244,222,.62)'; c.lineWidth = 1.4; path([[-47, -25], [47, -25], [47, 25], [-47, 25]]); c.closePath(); c.stroke(); path([[0, -25], [0, 25]]); c.stroke(); path(ring(0, 6, 0, 6.2832)); c.stroke();
    for (const s of [-1, 1]) { path([[s * 47, -8], [s * 28, -8], [s * 28, 8], [s * 47, 8]]); c.stroke(); const m = s > 0 ? Math.PI : 0, o = Math.asin(22 / 23.75), e = 41.75 - 23.75 * Math.cos(o); path([[s * 47, -22], [s * e, -22], ...ring(s * 41.75, 23.75, m + s * o, m - s * o), [s * e, 22], [s * 47, 22]]); c.stroke(); path(ring(s * 41.75, 1, 0, 6.2832)); c.strokeStyle = '#ff9a5c'; c.stroke(); c.strokeStyle = 'rgba(255,244,222,.62)'; }
    const y = H - G.bench, strip = c.createLinearGradient(0, y, 0, H); strip.addColorStop(0, '#1c212c'); strip.addColorStop(1, '#13171f'); c.fillStyle = strip; c.beginPath(); c.roundRect(G.left + 8, y, W - G.left - 16, G.bench - 8, 9); c.fill(); if (!W4.out) { c.fillStyle = '#a9afbc'; c.font = `12px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(L('The bench is empty.', '替补席是空的。'), G.left + 22, y + G.bench / 2 - 4); c.textBaseline = 'alphabetic'; } else { c.fillStyle = '#a9afbc'; c.font = `11px ${FONT}`; c.textAlign = 'left'; c.fillText(L('bench', '替补席'), G.left + 18, y + 16); }
    // A hundred lamps in an arc, the away team's from the left. The ones that changed hands keep a ring.
    const rows = 4, { R, cy, arc, flat } = G, lamps = []; for (let r = 0; r < rows; r++) { const rad = R * (1 - r * .115), n = [28, 26, 24, 22][r]; for (let i = 0; i < n; i++) lamps.push([(i + .5) / n, rad]); } lamps.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const now = 100 - W4.at * 100, was = 100 - Math.round(W4.from * 100), size = R * .035;
    lamps.forEach(([u, rad], i) => {
      const t = Math.PI * (1 - u), x = arc + Math.cos(t) * rad, y = cy - Math.sin(t) * rad * flat, away = i + .5 < now ? 1 : 0, col = away ? ink.away : ink.home, turned = W4.out && (i + .5 < was) !== !!away;
      if (W4.side[i] !== away) { W4.side[i] = away; W4.flash[i] = still || W4.new ? 0 : 1; } const hot = W4.flash[i]; if (hot > 0) { W4.flash[i] = Math.max(0, hot - dt / 420); busy = true; }
      const s = size * (5 + hot * 6); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .34 + hot * .5; c.drawImage(glow(col), x - s / 2, y - s / 2, s, s); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = col; c.beginPath(); c.arc(x, y, size * (.78 + hot * .3), 0, 7); c.fill(); c.fillStyle = `rgba(255,255,255,${.5 + hot * .5})`; c.beginPath(); c.arc(x, y, size * (.3 + hot * .4), 0, 7); c.fill();
      if (turned) { c.strokeStyle = '#fff'; c.lineWidth = Math.min(1.6, size * .3); c.beginPath(); c.arc(x, y, size * (1.25 + hot * .7), 0, 7); c.stroke(); }
    }); W4.new = false;
    const a = $('.xm-side.a', W4.f), h = $('.xm-side.h', W4.f), p = Math.round(W4.at * 100); if (a.dataset.v !== p + g.id) { a.dataset.v = p + g.id; a.innerHTML = `<b>${100 - p}%</b><span>${team(g.away)}</span>`; h.innerHTML = `<b>${p}%</b><span>${team(g.home)}</span>`; }
    a.style.top = h.style.top = cy - a.offsetHeight + 4 + 'px'; a.style.right = W - arc + 8 + 'px'; h.style.left = arc + 8 + 'px'; return busy;
  }

  // ------------------------------------------------------------------ 5. the whole day, again and again
  const A = { day: -1, seen: [], t: 1, fall: [], fast: false, on: true, want: null };
  const who5 = (k, i) => { const g = D.games[i]; return [...g.keep[0], ...g.keep[1]][k]; };
  function drawDay(f) { if (!f.dataset.made) makeDay(f); }
  function makeDay(f) {
    f.dataset.made = 1; const top = D.day.top, most = top[0][1], cell = (v, t) => `<li><b>${v}</b><span>${t}</span></li>`;
    body(f).innerHTML = `<div class="xm-stage"><div class="xm-board">${D.games.map(g => { const c = inks(g), r = result(g); return `<div style="--a:${c.away};--h:${c.home}"><small>${when(g.tip)}<span class="long">${L(' ET', '')}</span></small><p class="a"><i></i><span class="full">${team(g.away)}</span><span class="code">${g.away}</span><b>0</b></p><p class="h"><i></i><span class="full">${team(g.home)}</span><span class="code">${g.home}</span><b>0</b></p><u><s></s></u><em></em>${r ? `<em class="real">${L(`Really: ${r[1]}–${r[0]}`, `实际：${r[1]}–${r[0]}`)}</em>` : ''}</div>`; }).join('')}</div>
      <p class="xm-say big"></p><div class="xm-bar"><button type="button" class="xm-btn go" data-day>${L('Play another day', '再打一天')}</button><button type="button" class="xm-btn" data-many>${L(`Play ${D.day.sims.length} days`, `连打 ${D.day.sims.length} 天`)}</button><span class="xm-fine">${L('Only the final scores are simulated. The climb up to them is for show.', '模拟只给出最后比分，中间往上跳的过程只是动画。')}</span></div>
      <div class="xm-piles"></div><details class="xm-more"${small() ? '' : ' open'}><summary>${L('The chances over all the days', '所有模拟合起来的概率')}</summary><div class="xm-two"><div><p class="xm-h">${L('Top scorer of the whole day', '全天得分王')}</p><ol class="xm-tops">${top.map(([p, v]) => { const g = D.games.find(q => q.players.some(x => x.id === p) || q.keep.flat().includes(p)), home = g && (g.players.find(x => x.id === p) || {}).t === g.home, c = g ? inks(g) : {}; return `<li style="--c:${(home ? c.home : c.away) || GOLD};--w:${v / most * 100}%"><span>${name(p)}</span><b>${pct(v)}</b><i></i></li>`; }).join('')}</ol></div>
      <div><p class="xm-h">${L('Across the five games', '五场加起来')}</p><ul class="xm-nums wide">${cell(pct(D.day.fav[5]), L('all five favourites win', '五个热门全赢'))}${cell(D.day.expect.toFixed(1), L('favourites win, on average', '平均赢几个热门'))}${cell(pct(D.day.overtime), L('at least one overtime', '至少一场加时'))}${cell(pct(D.day.triple), L('at least one triple-double', '至少一个三双'))}${cell(pct(D.day.forty), L('somebody scores 40', '有人得到 40 分'))}${cell(D.day.thirty.toFixed(1), L('30-point games, on average', '平均几个 30 分'))}</ul></div></div></details></div>`;
    A.days = D.day.sims.map(s => { const best = s.map(v => v[4]).indexOf(Math.max(...s.map(v => v[4]))); return { s, right: s.filter((v, i) => (v[0] > v[1]) === (D.games[i].p > .5)).length, best, high: s[best][4], ot: s.some(v => v[2]) }; });
    const piles = $('.xm-piles', f); A.f = f; A.cards = $$('.xm-board > div', f).map(el => ({ a: $('.a b', el), h: $('.h b', el), bar: $('s', el), foot: $('em', el), el })); A.view = stage(piles, L('Each square is one simulated day, piled by how many favourites won and by the best score of the day.', '一个方块是模拟的一天，按赢了几个热门、当天最高分堆起来。'), drawPiles); A.view.onSize = () => { A.fall.forEach(d => { d.k = 1; }); };
    whenSeen($('.xm-board', f), () => { playDay(0); setTimeout(expect5, 600); }); new IntersectionObserver(e => { A.on = e[e.length - 1].isIntersecting; if (A.on && A.day >= 0 && (A.fast || A.t < 1)) run5(); }).observe($('.xm-stage', f));
    f.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('day' in b.dataset) { A.fast = false; many(); if (A.seen.length >= A.days.length) clear(); playDay(A.seen.length); } if ('many' in b.dataset) { if (A.fast) { A.fast = false; many(); return; } if (A.seen.length >= A.days.length) clear(); A.fast = true; A.owed = 0; settleDay(); many(); if (still) { while (A.seen.length < A.days.length) add(A.seen.length); A.fast = false; show5(A.days.length - 1, 1); done5(); } else run5(); } });
    const clear = () => { A.seen = []; A.fall = []; A.view.wake(); };
    addEventListener('visibilitychange', () => { if (!document.hidden && (A.fast || A.t < 1)) run5(); });
  }
  // How the best score of the day should spread: the i-th simulated game of each matchup makes the i-th day.
  async function expect5() {
    if (navigator.connection && navigator.connection.saveData) return; let best; try { for (const g of D.games) { const s = await sims(g); await window.inTurn(() => { best = best || new Uint8Array(s.n); for (let i = 0; i < Math.min(s.n, best.length); i++) for (let o = i * s.size + 3, end = (i + 1) * s.size; o < end; o += 4) if (s.a[o] > best[i]) best[i] = s.a[o]; }); } } catch (e) { return; }
    A.want = {}; for (const v of best) { const k = Math.floor(v / 5) * 5; A.want[k] = (A.want[k] || 0) + 1 / best.length; } A.view.wake();
  }
  const many = () => { $('[data-many]', A.f).textContent = A.fast ? L('Stop', '停') : L(`Play ${A.days.length} days`, `连打 ${A.days.length} 天`); };
  function add(i) { const d = A.days[i]; A.seen.push(i); A.fall.push({ d, k: still ? 1 : 0, n: A.fall.length }); A.view.wake(); }
  function settleDay() { if (A.t < 1) { A.t = 1; show5(A.day, 1); add(A.day); } }
  function playDay(i) { settleDay(); A.day = i % A.days.length; if (A.seen.length > A.day) A.day = A.seen.length % A.days.length; A.t = still ? 1 : 0; A.cards.forEach(c => c.el.classList.remove('best', 'awin', 'hwin')); $('.xm-say', A.f).innerHTML = `<b>${L(`Day ${A.seen.length + 1}`, `第 ${A.seen.length + 1} 天`)}</b> <span>${L('The five games are being played.', '五场比赛正在打。')}</span>`; if (still) { show5(A.day, 1); add(A.day); done5(); } else run5(); }
  // One loop for both ways of playing: a single day over four seconds, or all of them a few at a time.
  function run5() {
    if (A.running) return; A.running = true; let was = 0; const step = t => {
      const dt = was ? Math.min(60, t - was) : 16; was = t;
      if (A.fast) { A.owed += dt * (.012 + A.seen.length * .00045); while (A.owed >= 1 && A.seen.length < A.days.length) { A.owed--; add(A.seen.length); } show5(A.seen[A.seen.length - 1] || 0, 1); done5(); if (A.seen.length >= A.days.length) { A.fast = false; many(); done5(true); } }
      else { A.t = Math.min(1, A.t + dt / 4200); show5(A.day, A.t); if (A.t >= 1) { add(A.day); done5(true); } }
      if ((A.fast || A.t < 1) && !document.hidden && A.on) requestAnimationFrame(step); else A.running = false;
    }; requestAnimationFrame(step);
  }
  function show5(i, t) {
    const d = A.days[i]; A.cards.forEach((c, k) => {
      const [h, a, ot, top, pts] = d.s[k], from = k * .13, u = clamp((t - from) / (1 - 4 * .13 - .02), 0, 1), wob = (seed, v) => Math.round(v * clamp(u + Math.sin(u * 9 + seed) * .035 * Math.sin(Math.PI * u), 0, 1)), over = u >= 1;
      c.h.textContent = wob(k * 2 + i, h); c.a.textContent = wob(k * 3 + i * 7, a); c.bar.style.transform = `scaleX(${u})`; c.el.classList.toggle('on', u > 0 && !over); c.el.classList.toggle('awin', over && a > h); c.el.classList.toggle('hwin', over && h > a);
      c.foot.textContent = over ? `${(innerWidth <= 860 ? last : full)(who5(top, k))} ${pts}${L('', ' 分')}${ot ? L(' · overtime', ' · 加时') : ''}` : ''; c.el.classList.toggle('best', t >= 1 && k === d.best);
    });
  }
  function done5(loud) {
    const n = A.seen.length, d = A.days[A.seen[n - 1]], of = fn => A.seen.filter(i => fn(A.days[i])).length; if (!d) return;
    const single = n < 2 || (!A.fast && A.day === A.seen[n - 1]), star = full(who5(d.s[d.best][3], d.best));
    const t = single ? L(`Day ${n}: ${d.right} of 5 favourites won.`, `第 ${n} 天：5 个热门赢了 ${d.right} 个。`) : L(`${n} days played.`, `打了 ${n} 天。`);
    const sum = single ? L(`Top scorer: ${star}, ${d.high}. ${n < 2 ? 'It becomes the first square below.' : 'Its square is the white one below.'}`, `得分王：${star}，${d.high} 分。${n < 2 ? '它是下面的第一个方块。' : '下面白色的方块就是它。'}`) : L(`All five favourites won on ${of(x => x.right === 5)}, an overtime came on ${of(x => x.ot)}, and somebody scored 40 on ${of(x => x.high >= 40)}.`, `五个热门全赢的有 ${of(x => x.right === 5)} 天，有加时的 ${of(x => x.ot)} 天，有人得到 40 分的 ${of(x => x.high >= 40)} 天。`);
    $('.xm-say', A.f).innerHTML = `<b>${esc(t)}</b> <span>${esc(sum)}</span>`; if (loud) say(A.f, `${t}${L(' ', '')}${sum}`);
  }
  function drawPiles(c, W, H, dt) {
    const tight = W < 560, N = A.days.length, all = A.days, low = Math.floor(Math.min(...all.map(d => d.high)) / 5) * 5, topBin = Math.floor(Math.max(...all.map(d => d.high)) / 5) * 5, bins = range(low, topBin, 5);
    const charts = [{ x: 0, w: tight ? W : W * .47, y: 0, h: tight ? H / 2 - 4 : H, title: L('How many of the five favourites won', '五个热门赢了几个'), keys: [0, 1, 2, 3, 4, 5], of: d => d.right, label: v => v, ink: GOLD, want: k => D.day.fav[k] || 0 }, { x: tight ? 0 : W * .53, w: tight ? W : W * .47, y: tight ? H / 2 + 6 : 0, h: tight ? H / 2 - 6 : H, title: L('Best score by any player that day', '当天得分最高的人得了几分'), keys: bins, of: d => Math.floor(d.high / 5) * 5, label: v => `${v}–${v + 4}`, ink: '#9fd0ff', want: A.want && (k => A.want[k] || 0), span: [D.day.high[0], D.day.high[2]] }];
    let busy = false; A.fall.forEach(d => { if (d.k < 1) { d.k = Math.min(1, d.k + dt / 480); busy = true; } });
    for (const q of charts) {
      const wide = q.w / q.keys.length, floor = q.y + q.h - 22, room = q.h - (q.span ? tight ? 58 : 74 : tight ? 42 : 50), count = q.keys.map(k => all.filter(d => q.of(d) === k).length), most = Math.max(...count, ...(q.want ? q.keys.map(k => q.want(k) * N) : [])); let s = 12, per = 1; for (; s > 2; s -= .25) { per = Math.floor((wide - 8) / s); if (per > 0 && Math.ceil(most / per) * s <= room) break; }
      c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = `600 13px ${FONT}`; c.fillStyle = '#f2efe8'; c.fillText(q.title, q.x + 4, q.y + 13); c.textAlign = 'center'; c.font = `${tight && q.keys.length > 7 ? 11 : 12}px ${FONT}`;
      q.keys.forEach((k, i) => { const x = q.x + (i + .5) * wide; c.fillStyle = '#a5abb8'; c.fillText(tight && q.keys.length > 7 ? k + '+' : q.label(k), x, floor + 16); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x - per * s / 2, floor, per * s, 1); if (q.want) { const h = q.want(k) * N / per * s; c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x - per * s / 2 - 1.5, floor - h, per * s + 3, h); c.strokeStyle = 'rgba(255,255,255,.5)'; c.setLineDash([3, 3]); c.strokeRect(x - per * s / 2 - 1.5, floor - h, per * s + 3, h); c.setLineDash([]); } });
      if (q.span && tight) { c.textAlign = 'left'; c.fillStyle = '#c0c5d0'; c.font = `12px ${FONT}`; c.fillText(L(`${q.span[0]} to ${q.span[1]} on four days in five`, `五天里有四天在 ${q.span[0]} 到 ${q.span[1]} 之间`), q.x + 4, q.y + 29); }
      else if (q.span) { const at = v => q.x + ((v - q.keys[0]) / 5) * wide, a = at(q.span[0]), b = at(q.span[1] + 1), y = q.y + 40; c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(a, y + 6); c.lineTo(a, y); c.lineTo(b, y); c.lineTo(b, y + 6); c.stroke(); c.fillStyle = '#c0c5d0'; const t = L(`${q.span[0]} to ${q.span[1]} on four days in five`, `五天里有四天在 ${q.span[0]} 到 ${q.span[1]} 之间`); c.fillText(t, (a + b) / 2, y - 6); }
      const n = {}; for (const f of A.fall) { const i = q.keys.indexOf(q.of(f.d)); if (i < 0) continue; const m = n[i] = (n[i] || 0) + 1, col = (m - 1) % per, row = Math.floor((m - 1) / per), x = q.x + (i + .5) * wide - per * s / 2 + col * s, y = floor - (row + 1) * s, k = f.k * f.k; c.globalAlpha = clamp(f.k * 3, 0, 1); c.fillStyle = f === A.fall[A.fall.length - 1] ? '#fff' : q.ink; c.fillRect(x + .6, y - (1 - k) * (y - q.y - 20), s - 1.2, s - 1.2); } c.globalAlpha = 1;
    }
    return busy;
  }

  // ------------------------------------------------------------------ 6. how far to trust it
  const seasonName = y => `${y - 1}–${y.slice(2)}`;
  // Light lying along the line where both sides agree, warm above it and cool below.
  let lamp = 0; const lit = (X, Y) => { const id = `xm-lit${++lamp}`, x0 = X(0), x1 = X(1), y0 = Y(0), y1 = Y(1), at = (a, b) => `gradientUnits="userSpaceOnUse" x1="${mix(x0, x1, a[0])}" y1="${mix(y0, y1, a[1])}" x2="${mix(x0, x1, b[0])}" y2="${mix(y0, y1, b[1])}"`; return `<defs><linearGradient id="${id}" ${at([0, 1], [1, 0])}><stop offset="0" stop-color="#ffc46b" stop-opacity=".1"/><stop offset=".36" stop-color="#ffc46b" stop-opacity=".05"/><stop offset=".5" stop-color="#fff6e6" stop-opacity=".2"/><stop offset=".64" stop-color="#9fd0ff" stop-opacity=".05"/><stop offset="1" stop-color="#9fd0ff" stop-opacity=".11"/></linearGradient></defs><rect x="${x0}" y="${y1}" width="${x1 - x0}" height="${y0 - y1}" rx="6" fill="url(#${id})"/>`; };
  function drawRecord(f) {
    const years = Object.keys(D.record.seasons).sort(), now = years[years.length - 1]; if (!f.dataset.made) { f.dataset.made = 1; f.year = now; f.addEventListener('click', e => { const b = e.target.closest('[data-pick="year"] [data-k]'); if (b) { f.year = b.dataset.k; press($('[data-pick="year"]', f), f.year); f.plot(true); } }); }
    const j = D.record.joint, q = [['home', L('Home team wins', '主队赢'), 1], ['close', L('Decided by 5 or fewer', '分差不超过 5'), 1], ['rout', L('Won by 20 or more', '赢 20 分以上'), 1], ['overtime', L('Overtime', '加时'), 1], ['leader', L('Its pick leads the scoring', '它选的人得分最高'), 1], ['thirty', L('30-point games, per game', '每场 30 分人次'), 0], ['forty', L('40-point games, per game', '每场 40 分人次'), 0], ['double', L('Double-doubles, per game', '每场两双'), 0], ['triple', L('Triple-doubles, per game', '每场三双'), 0]].filter(([k]) => j[k]);
    const rows = q.map(([k, t, p]) => { const [a, b] = j[k], most = p ? .6 : 1.8, s = v => p ? pct(v, 1) : v.toFixed(2), X = v => clamp(v / most * 100, 0, 100); return `<li><span>${t}</span><div class="xm-gap"><i style="left:${Math.min(X(a), X(b))}%;width:${Math.abs(X(a) - X(b))}%"></i><u style="left:${X(a)}%"></u><b style="left:${X(b)}%"></b></div><em>${s(a)}</em><strong>${s(b)}</strong></li>`; }).join('');
    const table = years.map(y => { const s = D.record.seasons[y]; return `<tr><td>${seasonName(y)}${y === now ? L(' so far', ' 至今') : ''}</td><td>${num(s.games)}</td><td>${pct(s.right / s.games, 1)}</td><td>${pct(s.line_right / s.games, 1)}</td><td>${s.margin_mae.toFixed(1)}</td><td>${s.line_margin_mae.toFixed(1)}</td></tr>`; }).join('');
    body(f).innerHTML = `<div class="xm-stage"><div class="xm-two"><div><p class="xm-h">${L('It gave the home team this chance. How often did they win?', '它给主队这样的胜率，主队实际赢了多少？')}</p>${seg('year', f.year, years.map(y => [y, seasonName(y)]), L('Season', '赛季'))}<div class="xm-cal"></div><p class="xm-say"></p></div>
      <div><p class="xm-h">${L(`Simulated games against real ones, ${j.games} games`, `模拟与真实的 ${j.games} 场比赛`)}</p><p class="xm-key"><span><u></u>${L('it said', '它说的')}</span><span><b></b>${L('it happened', '实际发生的')}</span></p><ul class="xm-gaps"><li class="head"><span></span><div></div><em>${L('said', '预测')}</em><strong>${L('real', '实际')}</strong></li>${rows}</ul>
      <details class="xm-more"${small() ? '' : ' open'}><summary>${L('Against the closing betting line, season by season', '逐个赛季，对比临场盘口')}</summary><div class="xm-scroll"><table class="xm-table"><thead><tr><th rowspan="2">${L('Season', '赛季')}</th><th rowspan="2">${L('Games', '场次')}</th><th colspan="2">${L('Winners picked', '猜中胜负')}</th><th colspan="2">${L('Points off the margin', '分差误差（分）')}</th></tr><tr><th>StatsEye</th><th>${L('line', '盘口')}</th><th>StatsEye</th><th>${L('line', '盘口')}</th></tr></thead><tbody>${table}</tbody></table></div></details></div></div></div>`;
    const host = $('.xm-cal', f), W = clamp(host.clientWidth, 240, 460), m = 42, X = p => m + p * (W - m - 14), Y = p => W - m - p * (W - m - 14);
    host.innerHTML = `<svg viewBox="0 0 ${W} ${W}" role="group" aria-label="${L('Chances it gave across, share of games won upwards', '横轴是它给的概率，纵轴是实际赢球的比例')}">${lit(X, Y)}${[0, .25, .5, .75, 1].map(v => `<line class="grid" x1="${X(0)}" x2="${X(1)}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${X(0) - 7}" y="${Y(v) + 4}" text-anchor="end">${v * 100}%</text><text x="${X(v)}" y="${Y(0) + 18}" text-anchor="${v === 1 ? 'end' : 'middle'}">${v * 100}%</text>`).join('')}<line class="right" x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}"/><text x="${X(.03)}" y="${Y(.93)}">${L('↑ won more than it said', '↑ 赢得比它说的多')}</text><text x="${X(.99)}" y="${Y(.05)}" text-anchor="end">${L('won less than it said ↓', '赢得比它说的少 ↓')}</text><text x="${X(1)}" y="${W - 5}" text-anchor="end">${L('chance it gave the home team', '它给主队的胜率')} →</text><g class="dots"></g></svg>`;
    const g = $('.dots', host), told = $('.xm-say', f); const line_ = b => L(`When it said about ${pct(b[0])}, the home team won ${pct(b[1])} of ${b[2]} game${b[2] > 1 ? 's' : ''}.`, `它说约 ${pct(b[0])} 时，主队在 ${b[2]} 场里赢了 ${pct(b[1])}。`), read = b => { const t = line_(b); told.textContent = t; return t; };
    let first = !f.shown && !still; f.plot = plot; // the season buttons outlive this drawing
    function plot(loud) {
      const s = D.record.seasons[f.year]; while (g.children.length < s.bins.length) g.insertAdjacentHTML('beforeend', '<g tabindex="0" role="button"><line/><circle class="hit" r="20"/><circle class="halo"/><circle class="dot"/></g>'); while (g.children.length > s.bins.length) g.lastChild.remove();
      s.bins.forEach((b, i) => { const el = g.children[i], e = Math.sqrt(b[0] * (1 - b[0]) / b[2]), r = clamp(Math.sqrt(b[2]) * .85, 3, 16), u = Y(0) - Y(1); el.style.transitionDelay = first ? '0s' : f.shown ? '0s' : `${i * 45}ms`; el.style.transform = `translate(${X(b[0])}px,${Y(first ? b[0] : b[1])}px)`; const [l, , halo, dot] = el.children; l.setAttribute('y1', -Math.min(1 - b[1], e) * u); l.setAttribute('y2', Math.min(b[1], e) * u); halo.setAttribute('r', r + 5); dot.setAttribute('r', r); el.b = b; el.setAttribute('aria-label', line_(b)); });
      told.textContent = L(`${seasonName(f.year)}: ${num(s.right)} winners right out of ${num(s.games)}. Touch a dot to read it.`, `${seasonName(f.year)} 赛季：${num(s.games)} 场猜中 ${num(s.right)} 场。点一个圆点查看详情。`); if (loud) { f.shown = true; say(f, told.textContent); }
    }
    const on = (e, loud) => { const el = e.target.closest('.dots > g'); if (!el) return; [...g.children].forEach(x => x.classList.toggle('on', x === el)); const t = read(el.b); if (loud) say(f, t); }; host.addEventListener('pointerover', e => on(e)); host.addEventListener('click', e => on(e, true)); host.addEventListener('focusin', e => on(e)); host.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on(e, true); } }); plot(); if (first) whenSeen(host, () => { first = false; f.plot(); setTimeout(() => { f.shown = true; }, 900); }); // the dots start on the line and move to where they belong
  }

  // ------------------------------------------------------------------ 7. against the market
  function drawMarket(f) {
    const pts = D.points, side = p => { for (const g of D.games) { const v = g.players.find(q => q.id === p), home = v ? v.t === g.home : g.keep[0].includes(p); if (v || g.keep.flat().includes(p)) return home ? inks(g).home : inks(g).away; } return GOLD; };
    const by = new Map(); pts.forEach((v, i) => { if (!by.has(v[0])) by.set(v[0], []); by.get(v[0]).push({ i, n: v[1], m: v[2], s: v[3] }); }); by.forEach(v => v.sort((a, b) => a.n - b.n));
    const order = [...by].map(([p, v]) => [p, v.reduce((a, b) => Math.abs(b.s - b.m) > Math.abs(a.s - a.m) ? b : a)]).sort((a, b) => Math.abs(b[1].s - b[1].m) - Math.abs(a[1].s - a[1].m)).slice(0, 8);
    const row = (label, m, s, c, extra_) => `<${extra_ ? `button type="button" data-who="${extra_}" aria-pressed="false"` : 'div'} class="xm-duel" style="--c:${c}"><span><i></i>${label}</span><em>${m == null ? '—' : pct(m)}</em><strong>${pct(s)}</strong><div class="xm-gap">${m == null ? '' : `<i style="left:${Math.min(m, s) * 100}%;width:${Math.abs(m - s) * 100}%"></i><u style="left:${m * 100}%"></u>`}<b style="left:${s * 100}%"></b></div></${extra_ ? 'button' : 'div'}>`;
    body(f).innerHTML = `<div class="xm-stage"><div class="xm-two${order.length ? '' : ' bare'}"><div><p class="xm-h">${L('A player reaching 10, 20, 30 points: two opinions', '球员得到 10 分、20 分、30 分：两种看法')}</p><div class="xm-cal"></div><p class="xm-say"></p></div>
      <div><p class="xm-h">${L('Where they differ most', '分歧最大的地方')}</p><p class="xm-key"><span><u></u>${L('market', '市场')}</span><span><b></b>StatsEye</span></p><div class="xm-duels">${order.map(([p, b]) => row(`<q class="long">${name(p)}</q><q class="short">${last(p)}</q><small>${b.n}+</small>`, b.m, b.s, side(p), p)).join('')}</div>
      <p class="xm-h" style="margin-top:20px">${L('Home team wins', '主队赢球')}</p><div class="xm-duels">${D.games.map(g => row(`<q>${team(g.home)}</q>`, g.market.p, g.p, inks(g).home)).join('')}</div></div></div></div>`;
    if (!order.length) { $('.xm-say', f).textContent = L('No market prices for players were available.', '没有可用的球员市场价格。'); return; }
    const host = $('.xm-cal', f), W = clamp(host.clientWidth, 240, 520), little = W < 330, first = !f.shown && !still, m = 42, X = p => m + p * (W - m - 14), Y = p => W - m - p * (W - m - 14);
    host.innerHTML = `<svg viewBox="0 0 ${W} ${W}" role="img" aria-label="${L('Each dot is one player reaching one number of points: the market’s chance across, StatsEye’s chance up.', '每个点是一名球员得到某个分数：横轴是市场的概率，纵轴是 StatsEye 的概率。')}">${lit(X, Y)}${[0, .25, .5, .75, 1].map(v => `<line class="grid" x1="${X(0)}" x2="${X(1)}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${X(0) - 7}" y="${Y(v) + 4}" text-anchor="end">${v * 100}%</text><text x="${X(v)}" y="${Y(0) + 18}" text-anchor="${v === 1 ? 'end' : 'middle'}">${v * 100}%</text>`).join('')}<line class="right" x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}"/>${little ? '' : `<text x="${X(.03)}" y="${Y(.95)}">${L('↑ StatsEye likes him more', '↑ StatsEye 更看好')}</text><text x="${X(.99)}" y="${Y(.04)}" text-anchor="end">${L('the market likes him more ↓', '市场更看好 ↓')}</text>`}<text x="${X(1)}" y="${W - 5}" text-anchor="end">${L('market', '市场')} →</text>
      ${[...by].map(([p, v]) => `<g class="who" data-who="${p}" style="--c:${side(p)}"><path d="${v.map((b, i) => `${i ? 'L' : 'M'}${X(b.m).toFixed(1)} ${Y(b.s).toFixed(1)}`).join('')}"/>${v.map(b => `<line x1="${X(b.m)}" x2="${X(b.m)}" y1="${Y(b.s)}" y2="${Y(b.m)}"/><circle style="--dy:${(Y(b.m) - Y(b.s)).toFixed(1)}px;--n:${b.i}" cx="${X(b.m)}" cy="${Y(b.s)}" r="4.8"/><text x="${X(b.m) + (Y(b.s) > Y(.1) ? -4 : 9)}" y="${Y(b.s) + (Y(b.s) > Y(.1) ? -9 : 15)}">${b.n}+</text>`).join('')}</g>`).join('')}</svg>${little ? `<p class="xm-hint">${L('Above the line StatsEye likes him more, below it the market does.', '线上方是 StatsEye 更看好，下方是市场更看好。')}</p>` : ''}`;
    if (first) { host.classList.add('wait'); whenSeen(host, () => { host.classList.remove('wait'); f.shown = true; }); }
    const show = (p, loud, n) => { f.who = p; $$('.who', host).forEach(g => { g.classList.toggle('on', g.dataset.who === p); if (g.dataset.who === p) g.parentNode.append(g); }); $$('button[data-who]', f).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.who === p))); const v = by.get(p), b = v.find(x => x.i === n) || v.reduce((a, c) => Math.abs(c.s - c.m) > Math.abs(a.s - a.m) ? c : a), t = L(`${full(p)}, ${b.n} points or more: market ${pct(b.m)}, StatsEye ${pct(b.s)}.`, `${full(p)}得到 ${b.n} 分以上：市场 ${pct(b.m)}，StatsEye ${pct(b.s)}。`); $('.xm-say', f).textContent = t; if (loud) say(f, t); };
    const near = (e, reach_) => { const r = host.firstChild.getBoundingClientRect(), k = W / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; let best = -1, d = reach_; pts.forEach((v, i) => { const q = Math.hypot(X(v[2]) - x, Y(v[3]) - y); if (q < d) { d = q; best = i; } }); return best; };
    host.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const i = near(e, 26); if (i >= 0) show(pts[i][0], false, i); }); host.addEventListener('click', e => { const i = near(e, 44); if (i >= 0) show(pts[i][0], true, i); }); $$('button[data-who]', f).forEach(b => b.addEventListener('click', () => show(b.dataset.who, true))); show(by.has(f.who) ? f.who : order[0][0]);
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
  let was = innerWidth, later; const wasSmall = () => was <= 700;
  addEventListener('resize', () => { if (innerWidth === was) return; clearTimeout(later); later = setTimeout(() => { const flipped = wasSmall() !== small(); was = innerWidth; ['xm-record', 'xm-market'].concat(flipped ? ['xm-players'] : []).forEach(id => { const f = document.getElementById(id); if (f && f.draw) f.draw(); }); if (slate.arena && hero.tags) buildTags(slate); }, 180); });
  document.addEventListener('click', e => {
    const f = e.target.closest('.xm'), b = e.target.closest('button');
    if (f && b && D) {
      const pick = b.closest('[data-pick]'), what = pick && pick.dataset.pick;
      if (what === 'game') { choose(b.dataset.k); const g = D.games[S.game]; say(f, `${team(g.home)} ${pct(g.p)}${COMMA}${team(g.away)} ${other(g.p)}`); }
      else if (what === 'stat') { S.stat = b.dataset.k; f.draw(); }
      else if (what === 'view') { hero.view = b.dataset.k; showArena(slate, true); say(f, $('.xm-say', f).textContent); }
      else if ('all' in b.dataset) { P.all = !P.all; f.draw(); }
      else if (b.classList.contains('drop')) { conds.splice(+b.closest('.xm-cond').dataset.i, 1); f.draw(); $('[data-add] button', f).focus({ preventScroll: true }); }
      else if (b.closest('[data-add]') && conds.length < 5) {
        const g = D.games[S.game], used = conds.filter(c => c.k === 'player').map(c => c.p), free = bestOf(g).find(v => !used.includes(v.id)), k = b.dataset.k; if (k === 'player' && !free) return;
        conds.push(k === 'win' ? { k, v: g.p > .5 ? g.home : g.away } : k === 'player' ? { k, p: free.id, s: 'pts', n: Math.max(5, Math.round(free.pts / 5) * 5) } : k === 'total' ? { k, d: '>', n: Math.round(g.total / 5) * 5 } : k === 'margin' ? { k, d: '<', n: 5 } : { k }); f.draw(); const c = $('.xm-cond:last-child select, .xm-cond:last-child .drop', f); if (c) c.focus({ preventScroll: true });
      }
      return;
    }
    const a = e.target.closest('a.act[href^="#xm-"]');
    if (a) loaded.then(() => {
      const d = a.dataset, t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return;
      if (d.q) { t.next = JSON.parse(d.q); t.dataset.g = ''; } if (d.p) t.next4 = d.p;
      if (d.stat) { S.stat = d.stat; P.pin = null; } if (t === slate) hero.view = 'margin';
      if (d.game) choose(D.games.findIndex(g => g.home === d.game));
    });
  });
  document.addEventListener('change', e => {
    const f = e.target.closest('#xm-ask'), s = e.target.closest('.xm-cond select'); if (!f || !s) return;
    const c = conds[+s.closest('.xm-cond').dataset.i], k = s.dataset.f; c[k] = k === 'n' ? +s.value : s.value;
    if (k === 's') { c.n = LEAST[c.s]; f.draw(); $(`.xm-cond[data-i="${conds.indexOf(c)}"] [data-f="s"]`, f).focus({ preventScroll: true }); } else answer(f);
  });
})();
