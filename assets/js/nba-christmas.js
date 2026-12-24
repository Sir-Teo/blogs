/* "Five games on Christmas Day": StatsEye's forecasts, and 3,000 simulated games of each one to
   ask questions of. No libraries. Both languages are written here, so there is no words file. */
(function () {
  'use strict';
  const $ = (s, e = document) => e.querySelector(s), slate = document.getElementById('xm-slate');
  if (!slate) return;
  const zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => zh ? cn : en;
  const TEAM = { SAS: ['Spurs', '马刺'], NYK: ['Knicks', '尼克斯'], MIA: ['Heat', '热火'], BOS: ['Celtics', '凯尔特人'], PHI: ['76ers', '76人'], LAL: ['Lakers', '湖人'], OKC: ['Thunder', '雷霆'], MIN: ['Timberwolves', '森林狼'], DEN: ['Nuggets', '掘金'], GSW: ['Warriors', '勇士'] };
  const team = t => TEAM[t][zh ? 1 : 0], esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pct = (v, d = 0) => v > 0 && v < .01 && !d ? '<1%' : (v * 100).toFixed(d) + '%', S = window.__xm = { game: 0 };
  let D; const name = p => esc(D.names[p][zh ? 1 : 0]);
  const base = slate.dataset.src.replace(/christmas\.json.*/, '');
  const when = t => new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }).format(t * 1000);
  const wide = f => Math.max(260, body(f).clientWidth), other = p => (100 - Math.round(p * 100)) + '%', body = f => $('.xm-body', f), redraw = [], say = (f, t) => { const s = $('.xm-status', f); if (s) s.textContent = t; };
  const tabs = (now, items) => `<div class="tabs" role="group">${items.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${String(k) === String(now)}">${t}</button>`).join('')}</div>`;
  const gameTabs = () => tabs(S.game, D.games.map((g, i) => [i, `${team(g.away)} @ ${team(g.home)}`]));
  function choose(i) { S.game = +i; redraw.forEach(f => f()); }

  // ------------------------------------------------------------------ the five games
  function bars(values, from, step, colour, marks, label, w = 560, h = 150) {
    const n = values.length, bw = w / n, top = Math.max(...values) * 1.08, x = v => (v - from) / step * bw;
    let out = values.map((v, i) => v ? `<rect x="${(i * bw + .5).toFixed(1)}" y="${(h - v / top * h).toFixed(1)}" width="${Math.max(1, bw - 1).toFixed(1)}" height="${(v / top * h).toFixed(1)}" fill="${colour(from + i * step)}"/>` : '').join('');
    out += `<line x1="0" x2="${w}" y1="${h}" y2="${h}" stroke="var(--line-2)"/>`;
    marks.sort((a, b) => a.at - b.at).forEach((m, i) => { const at = Math.max(2, Math.min(w - 2, x(m.at))), left = marks.length > 1 ? !i : at > w / 2, end = left ? 'end' : 'start'; out += `<line x1="${at}" x2="${at}" y1="${m.y - 3}" y2="${h}" stroke="var(--fg)" stroke-width="1.5"${m.dash ? ' stroke-dasharray="3 3"' : ''}/><text class="strong" x="${at + (left ? -5 : 5)}" y="${m.y + 8}" text-anchor="${end}">${m.t}</text>`; });
    return { out, x, label, w, h };
  }
  function chart(b, ticks) {
    return `<svg viewBox="0 -20 ${b.w} ${b.h + 42}" role="img" aria-label="${b.label}">${b.out}${ticks.map(([v, t]) => `<text x="${b.x(v)}" y="${b.h + 17}" text-anchor="middle">${t}</text>`).join('')}</svg>`;
  }
  const line = g => { const s = g.market.spread; return s === 0 ? L('even', '持平') : `${s < 0 ? team(g.home) : team(g.away)} −${Math.abs(s)}`; };
  const ours = g => `${g.margin > 0 ? team(g.home) : team(g.away)} −${Math.abs(g.margin).toFixed(1)}`;
  function result(g) { return D.results && D.results[g.id]; }
  function drawSlate() {
    const f = slate, rows = D.games.map((g, i) => { const r = result(g); return `<button type="button" class="xm-game" data-g="${i}" aria-pressed="${i === S.game}">
      <span class="xm-when">${L(`${when(g.tip)} ET`, `美东 ${when(g.tip)}`)}</span>
      <span class="xm-win"><span class="xm-names"><span><b class="a">${team(g.away)}</b> ${other(g.p)}</span><span>${pct(g.p)} <b class="h">${team(g.home)}</b></span></span>
      <span class="xm-bar"><i class="ba" style="width:${(1 - g.p) * 100}%"></i><i class="bh" style="width:${g.p * 100}%"></i>${g.market.p ? `<u style="left:${(1 - g.market.p) * 100}%"></u>` : ''}</span></span>
      <span class="xm-score"><span class="a">${r ? r[1] : g.score[1]}</span>–<span class="h">${r ? r[0] : g.score[0]}</span><small>${r ? L(`final · said ${g.score[1]}–${g.score[0]}`, `终场 · 预测 ${g.score[1]}–${g.score[0]}`) : L('expected score', '预计比分')}</small></span></button>`; }).join('');
    const g = D.games[S.game], fair = g.sim, side = (t, k) => (g.stakes[t] || {})[k];
    const narrow = innerWidth <= 700, margin = chart(bars(g.margins, -40, 1, m => m > 0 ? 'var(--home)' : 'var(--away)', [{ at: g.margin + .5, y: -12, t: `StatsEye: ${ours(g)}` }, ...(g.market.spread == null ? [] : [{ at: -g.market.spread + .5, y: -12, dash: 1, t: L(`line: ${line(g)}`, `盘口：${line(g)}`) }])], L(`How likely each final margin is. ${team(g.home)} win with a chance of ${pct(g.p)}.`, `每种分差的可能性。${team(g.home)}获胜的概率是 ${pct(g.p)}。`), narrow ? wide(f) : Math.round((wide(f) - 32) * .615)),
      (wide(f) < 380 ? [-30, -15, 0, 15, 30] : [-30, -20, -10, 0, 10, 20, 30]).map(v => [v + .5, v ? Math.abs(v) : L('level', '平')]));
    const why = [['teams', L('How the teams have played', '两队的表现')], ['players', L('Who is on the floor', '场上的人')], ['court', L('Home court', '主场')], ['rest', L('Rest', '休息')]].filter(([k]) => Math.abs(g.why[k] || 0) >= .05).map(([k, t]) => `<dt>${t}</dt><dd class="${g.why[k] > 0 ? 'h' : 'a'}">${team(g.why[k] > 0 ? g.home : g.away)} +${Math.abs(g.why[k]).toFixed(1)}</dd>`).join('');
    const stakes = [g.away, g.home].map(t => { const s = side(t, 'playoffs'), v = s || side(t, 'title'); return v ? `<dt>${team(t)}: ${v === s ? L('makes the playoffs', '打进季后赛') : L('wins the title', '夺冠')}</dt><dd>${pct(v[2])} → ${pct(v[1])}</dd>` : ''; }).join('');
    body(f).innerHTML = `<div class="xm-games">${rows}</div><p class="xm-key"><span><i style="background:var(--away)"></i>${L('away wins', '客队赢')}</span><span><i style="background:var(--home)"></i>${L('home wins', '主队赢')}</span><span><i class="line"></i>${L('where the betting market puts it', '博彩市场的看法')}</span></p>
      <div class="xm-detail"><div><p class="xm-h">${L(`${team(g.away)} at ${team(g.home)}: who wins, by how many points`, `${team(g.away)}客场对${team(g.home)}：谁赢，赢几分`)}</p>${margin}<p class="xm-h" style="margin-top:14px">${L('What moves the forecast, in points', '这个预测由什么推动（分）')}</p><dl>${why}</dl></div>
      <div><p class="xm-h">${L('Chances in this game', '这场比赛的概率')}</p><dl>
      <dt>${L('Decided by 5 points or fewer', '分差不超过 5 分')}</dt><dd>${pct(fair.close)}</dd><dt>${L('Won by 20 or more', '赢 20 分以上')}</dt><dd>${pct(fair.rout)}</dd><dt>${L('Goes to overtime', '打进加时')}</dt><dd>${pct(fair.overtime)}</dd>
      <dt>${L('Both teams’ points', '两队总分')}</dt><dd>${g.total.toFixed(0)}</dd><dt>${L('Total, four times in five', '总分的八成区间')}</dt><dd>${Math.round(g.t80[0])}–${Math.round(g.t80[1])}</dd><dt>${L('Betting line on the total', '总分盘口')}</dt><dd>${g.market.total ?? '—'}</dd>
      <dt>${L('Somebody scores 40', '有人得到 40 分')}</dt><dd>${pct(fair.forty)}</dd><dt>${L('Somebody has a triple-double', '有人拿到三双')}</dt><dd>${pct(fair.triple)}</dd></dl>
      ${stakes ? `<p class="xm-h" style="margin-top:14px">${L('If they lose → if they win', '输了 → 赢了')}</p><dl>${stakes}</dl>` : ''}</div></div>`;
  }
  slate.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) { choose(b.dataset.g); $(`[data-g="${b.dataset.g}"]`, slate).focus({ preventScroll: true }); const g = D.games[S.game]; say(slate, `${team(g.home)} ${pct(g.p)}, ${team(g.away)} ${other(g.p)}`); } });

  // ------------------------------------------------------------------ the players
  const STAT = { pts: [L('Points', '得分'), 0, 50], reb: [L('Rebounds', '篮板'), 1, 22], ast: [L('Assists', '助攻'), 2, 16], fg3: [L('Threes', '三分'), 3, 9] };
  S.stat = 'pts';
  function drawPlayers(f) {
    const g = D.games[S.game], [label, k, most] = STAT[S.stat], pts = S.stat === 'pts', all = f.dataset.all === '1';
    const tr = v => `<tr><td>${name(v.id)}${v.play < .9 ? `<br><small>${L(`${pct(v.play)} to play`, `出场 ${pct(v.play)}`)}</small>` : ''}</td><td>${v[S.stat].toFixed(1)}</td><td style="width:45%"><span class="xm-range ${v.t === g.home ? 'at-h' : 'at-a'}" title="${v.r[k][0]}–${v.r[k][1]}"><i style="left:${Math.min(100, v.r[k][0] / most * 100)}%;width:${Math.min(100, (v.r[k][1] - v.r[k][0]) / most * 100)}%"></i><b style="left:${Math.min(100, v[S.stat] / most * 100)}%"></b></span></td><td class="wide-only">${v.r[k][0]}–${v.r[k][1]}</td>${pts ? `<td>${pct(v.p[2])}</td><td class="wide-only">${pct(v.top)}</td>` : `<td>${pct(v.dd)}</td><td class="wide-only">${pct(v.td)}</td>`}</tr>`;
    const out = t => { const of = k => D.status.filter(s => s[0] === t && (k === 'Out' ? s[2] === 'Out' : s[2] !== 'Out' && s[2] !== 'Available')).map(s => name(s[1])).join(L(', ', '、')), a = of('Out'), b = of('?'); return a || b ? `<tr><td colspan="6"><small>${a ? L(`Out: ${a}. `, `缺阵：${a}。`) : ''}${b ? L(`In doubt: ${b}.`, `存疑：${b}。`) : ''}</small></td></tr>` : ''; };
    const part = t => { const ps = g.players.filter(v => v.t === t).sort((a, b) => b[S.stat] * b.play - a[S.stat] * a.play); return `<tr class="xm-team"><td colspan="6" class="${t === g.home ? 'h' : 'a'}">${team(t)}</td></tr>` + (all ? ps : ps.slice(0, 6)).map(tr).join('') + out(t); };
    body(f).innerHTML = `<div class="fig-controls" data-pick="game">${gameTabs()}</div><div class="fig-controls" data-pick="stat">${tabs(S.stat, Object.entries(STAT).map(([a, v]) => [a, v[0]]))}</div>
      <div class="xm-scroll"><table><thead><tr><th>${L('If they play', '如果出场')}</th><th>${L('average', '平均')}</th><td></td><th class="wide-only">${L('4 in 5', '八成')}</th>${pts ? `<th>${L('30+', '30+')}</th><th class="wide-only">${L('leads all', '全场最高')}</th>` : `<th>${L('dbl-dbl', '两双')}</th><th class="wide-only">${L('triple-dbl', '三双')}</th>`}</tr></thead><tbody>${part(g.away)}${part(g.home)}</tbody></table></div>
      <p style="margin:12px 0 0"><button type="button" class="btn" data-all>${all ? L('Show the main players', '只看主力') : L('Show everybody', '看所有人')}</button></p>`;
  }

  // ------------------------------------------------------------------ ask your own question
  const cache = {};
  async function sims(g) {
    const k = `${g.away}-${g.home}`.toLowerCase();
    if (!cache[k]) cache[k] = fetch(`${base}${k}.bin?v=${D.asof}`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Uint8Array(b)).catch(e => { delete cache[k]; throw e; });
    return cache[k];
  }
  const KIND = { win: L('winner', '胜者'), player: L('a player', '球员'), total: L('total points', '总分'), margin: L('margin', '分差'), ot: L('overtime', '加时') };
  let conds = [];
  const least = { pts: 25, reb: 10, ast: 8, fg3: 3 };
  function starter(i) {
    const g = D.games[i], best = g.players.slice().sort((a, b) => b.pts * b.play - a.pts * a.play)[0];
    return [{ k: 'win', v: best.t }, { k: 'player', p: best.id, s: 'pts', n: 30 }];
  }
  const range = (a, b, d) => Array.from({ length: Math.floor((b - a) / d) + 1 }, (_, i) => a + i * d);
  const select = (f, now, items, label) => `<select data-f="${f}" aria-label="${label}">${items.map(([v, t]) => `<option value="${v}"${String(v) === String(now) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  function condition(c, g) {
    if (c.k === 'win') return select('v', c.v, [g.away, g.home].map(t => [t, team(t)]), KIND.win) + L('win', '赢球');
    if (c.k === 'player') return select('p', c.p, [...g.keep[1], ...g.keep[0]].map(p => [p, name(p)]), KIND.player) + L('has at least', '至少拿到') + select('n', c.n, range(1, c.s === 'pts' ? 60 : 25, 1).map(v => [v, v]), L('at least', '至少')) + select('s', c.s, Object.entries(STAT).map(([a, v]) => [a, v[0].toLowerCase()]), L('statistic', '数据'));
    if (c.k === 'total') return L('both teams score', '两队合计') + select('d', c.d, [['>', L('more than', '超过')], ['<', L('fewer than', '少于')]], KIND.total) + select('n', c.n, range(170, 280, 5).map(v => [v, v]), KIND.total) + L('points', '分');
    if (c.k === 'margin') return L('the winning margin is', '分差') + select('d', c.d, [['<', L('at most', '不超过')], ['>', L('at least', '至少')]], KIND.margin) + select('n', c.n, range(1, 40, 1).map(v => [v, v]), KIND.margin) + L('points', '分');
    return L('it goes to overtime', '打进加时');
  }
  function test(c, g, a, o) {
    const h = a[o + 1], w = a[o + 2];
    if (c.k === 'win') return (h > w) === (c.v === g.home);
    if (c.k === 'total') return c.d === '>' ? h + w > c.n : h + w < c.n;
    if (c.k === 'margin') return c.d === '<' ? Math.abs(h - w) <= c.n : Math.abs(h - w) >= c.n;
    if (c.k === 'ot') return a[o] > 0;
    return a[o + 3 + 4 * [...g.keep[0], ...g.keep[1]].indexOf(c.p) + STAT[c.s][1]] >= c.n;
  }
  const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  let turn = 0;
  async function answer(f) {
    const g = D.games[S.game], my = ++turn, out = $('.xm-out', f); let a;
    try { a = await sims(g); } catch (e) { out.innerHTML = `<p class="fig-note">${L('The simulated games could not load.', '模拟比赛没有加载成功。')}</p>`; return; }
    if (my !== turn) return;
    const ps = [...g.keep[0], ...g.keep[1]], size = 3 + 4 * ps.length, n = a.length / size, one = conds.map(() => 0); let both = 0, pick = -1; const on = [];
    for (let i = 0; i < n; i++) { let ok = true; conds.forEach((c, j) => { if (test(c, g, a, i * size)) one[j]++; else ok = false; }); if (ok) { both++; if (pick < 0) pick = i; } if (i < 500) on.push(ok); }
    const p = both / n, apart = one.reduce((x, v) => x * v / n, 1), much = p > 0 && apart > 0 ? p / apart : 1;
    const tie = conds.length < 2 || p < .004 ? '' : much > 1.07 ? L(` These things help each other: if they had nothing to do with one another it would be ${pct(apart)}.`, `这几件事会互相促进：如果毫无关系，只有 ${pct(apart)}。`) : much < .93 ? L(` These things get in each other’s way: if they had nothing to do with one another it would be ${pct(apart)}.`, `这几件事会互相妨碍：如果毫无关系，会有 ${pct(apart)}。`) : L(' These things hardly affect each other.', '这几件事几乎互不影响。');
    let sample = '';
    if (pick >= 0) {
      const o = pick * size, top = ps.map((q, j) => [q, a[o + 3 + 4 * j], a[o + 4 + 4 * j], a[o + 5 + 4 * j]]).sort((x, y) => y[1] - x[1]).slice(0, 3);
      sample = `<p class="fig-note">${L('One such game: ', '其中一场：')}${team(g.away)} ${a[o + 2]}, ${team(g.home)} ${a[o + 1]}${a[o] ? L(` after ${a[o] > 1 ? a[o] + ' overtimes' : 'overtime'}`, `（${a[o] > 1 ? a[o] + ' 个' : ''}加时）`) : ''}. ${top.map(t => L(`${name(t[0])} ${many(t[1], 'point')}, ${many(t[2], 'rebound')}, ${many(t[3], 'assist')}`, `${name(t[0])} ${t[1]} 分 ${t[2]} 篮板 ${t[3]} 助攻`)).join(L('; ', '；'))}.</p>`.replace(/\.(<\/p>| )/g, zh ? '。$1' : '.$1');
    }
    const words = conds.length ? L(`${both.toLocaleString()} of ${n.toLocaleString()} simulated games.`, `${n.toLocaleString()} 场模拟中有 ${both.toLocaleString()} 场。`) + tie : L('Add a condition to ask a question.', '加一个条件，就能提问。');
    out.innerHTML = `<div class="xm-answer"><strong>${conds.length ? pct(p, p && p < .1 ? 1 : 0) : '—'}</strong><span>${words}</span></div>${conds.length ? `<div class="xm-dots" aria-hidden="true">${on.map(v => `<i${v ? ' class="on"' : ''}></i>`).join('')}</div>` : ''}${conds.length ? sample : ''}`;
    say(f, `${pct(p, 1)}. ${words}`);
  }
  function drawAsk(f) {
    const g = D.games[S.game]; if (f.dataset.g !== String(S.game)) { conds = f.next || starter(S.game); f.next = null; f.dataset.g = S.game; }
    body(f).innerHTML = `<div class="fig-controls" data-pick="game">${gameTabs()}</div><div class="xm-conds">${conds.map((c, i) => `<div class="xm-cond" data-i="${i}">${i ? `<span class="dim">${L('and', '并且')}</span>` : ''}${condition(c, g)}<button type="button" class="drop" aria-label="${L('Remove this condition', '去掉这个条件')}">×</button></div>`).join('')}</div>
      <div class="pills" data-add>${Object.entries(KIND).map(([k, t]) => `<button type="button" data-k="${k}">+ ${t}</button>`).join('')}</div><div class="xm-out" style="min-height:190px"></div>`;
    answer(f);
  }

  // ------------------------------------------------------------------ in or out
  function drawWhat(f) {
    const g = D.games[S.game], at = p => Math.max(2, Math.min(98, (p - .15) / .75 * 100)), room = innerWidth <= 700 ? wide(f) - 16 : wide(f) - 224;
    body(f).innerHTML = `<div class="fig-controls" data-pick="game">${gameTabs()}</div><p class="xm-key" style="justify-content:space-between;margin:0 0 4px"><span class="a">← ${L(`${team(g.away)} favoured`, `${team(g.away)}占优`)}</span><span class="h">${L(`${team(g.home)} favoured`, `${team(g.home)}占优`)} →</span></p><div class="xm-what">${g.what.sort((a, b) => Math.abs(b.inn[0] - b.out[0]) - Math.abs(a.inn[0] - a.out[0])).map(v => {
      const c = v.t === g.home ? 'var(--home)' : 'var(--away)', a = at(v.inn[0]), b = at(v.out[0]), near = Math.abs(a - b) / 100 * room < 64;
      return `<div><b>${name(v.id)}</b><br><small>${v.mates.filter(m => m[1] >= .3).length ? L('Without them: ', '缺阵时：') + v.mates.filter(m => m[1] >= .3).slice(0, 2).map(m => `${name(m[0])} +${m[1]}`).join(L(', ', '，')) : team(v.t)}</small></div><div><div class="xm-move" style="--c:${c};--half:${at(.5)}%"><i style="left:${Math.min(a, b)}%;width:${Math.abs(a - b)}%"></i><b style="left:${b}%"></b><b class="in" style="left:${a}%"></b>${near ? `<em style="left:${(a + b) / 2}%">${L(`${pct(v.inn[0])} in, ${pct(v.out[0])} out`, `出战 ${pct(v.inn[0])}，缺阵 ${pct(v.out[0])}`)}</em>` : `<em style="left:${a}%">${L('in', '出战')} ${pct(v.inn[0])}</em><em style="left:${b}%">${L('out', '缺阵')} ${pct(v.out[0])}</em>`}</div></div>`; }).join('')}</div>`;
  }

  // ------------------------------------------------------------------ the whole day
  let day = 0;
  function drawDay(f) {
    const s = D.day.sims[day % D.day.sims.length], best = s.map(v => v[4]).indexOf(Math.max(...s.map(v => v[4]))); let right = 0;
    const cards = D.games.map((g, i) => { const [h, a, ot, top, pts] = s[i], who = [...g.keep[0], ...g.keep[1]][top], fav = (h > a) === (g.p > .5); if (fav) right++; return `<div><p class="${a > h ? 'w' : ''}"><span class="a">${team(g.away)}</span><span>${a}</span></p><p class="${h > a ? 'w' : ''}"><span class="h">${team(g.home)}</span><span>${h}</span></p><small>${name(who)} ${pts}${L('', ' 分')}${ot ? L(' · overtime', ' · 加时') : ''}</small></div>`; }).join('');
    body(f).innerHTML = `<div class="xm-day">${cards}</div><p style="margin:0 0 18px"><button type="button" class="btn" data-day>${L('Play the day again', '再打一天')}</button> <span class="dim" style="margin-left:10px">${L(`${right} of 5 favourites won. Top scorer: ${name([...D.games[best].keep[0], ...D.games[best].keep[1]][s[best][3]])}, ${s[best][4]}.`, `5 个热门赢了 ${right} 个。当天得分王：${name([...D.games[best].keep[0], ...D.games[best].keep[1]][s[best][3]])}，${s[best][4]} 分。`)}</span></p>
      <div class="xm-two"><div><p class="xm-h">${L('Top scorer of the whole day', '全天得分王')}</p><dl>${D.day.top.map(([p, c]) => `<dt>${name(p)}</dt><dd>${pct(c)}</dd>`).join('')}</dl></div><div><p class="xm-h">${L('Across the five games', '五场加起来')}</p><dl><dt>${L('All five favourites win', '五个热门全赢')}</dt><dd>${pct(D.day.fav[5])}</dd><dt>${L('Favourites that win, on average', '平均赢几个热门')}</dt><dd>${D.day.expect.toFixed(1)}</dd><dt>${L('At least one overtime', '至少一场加时')}</dt><dd>${pct(D.day.overtime)}</dd><dt>${L('At least one triple-double', '至少一个三双')}</dt><dd>${pct(D.day.triple)}</dd><dt>${L('Somebody scores 40', '有人得到 40 分')}</dt><dd>${pct(D.day.forty)}</dd><dt>${L('30-point games, on average', '平均几个 30 分')}</dt><dd>${D.day.thirty.toFixed(1)}</dd><dt>${L('Best score of the day, four times in five', '全天最高分的八成区间')}</dt><dd>${D.day.high[0]}–${D.day.high[2]}</dd></dl></div></div>`;
  }

  // ------------------------------------------------------------------ how far to trust it
  function drawRecord(f) {
    const r = D.record.seasons['2027'], W = Math.min(360, wide(f)), X = p => 40 + p * (W - 50), Y = p => W - 34 - p * (W - 56);
    const cal = `<svg viewBox="0 0 ${W} ${W}" style="max-width:360px" role="img" aria-label="${L('Said against happened, this season', '本赛季：预测与实际')}"><line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="var(--line-2)" stroke-dasharray="4 4"/>${[0, .5, 1].map(v => `<line x1="${X(0)}" x2="${X(1)}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${X(0) - 6}" y="${Y(v) + 4}" text-anchor="end">${v * 100}%</text><text x="${X(v)}" y="${Y(0) + 16}" text-anchor="${v === 1 ? 'end' : 'middle'}">${v * 100}%</text>`).join('')}${r.bins.map(b => { const e = Math.sqrt(b[0] * (1 - b[0]) / b[2]); return `<line x1="${X(b[0])}" x2="${X(b[0])}" y1="${Y(Math.max(0, b[1] - e))}" y2="${Y(Math.min(1, b[1] + e))}" stroke="var(--home)" stroke-width="1.5" opacity=".45"/><circle cx="${X(b[0])}" cy="${Y(b[1])}" r="${Math.max(3, Math.sqrt(b[2]) * .8)}" fill="var(--home)"><title>${pct(b[0])} → ${pct(b[1])} (${b[2]})</title></circle>`; }).join('')}<text x="${X(1)}" y="${Y(0) + 31}" text-anchor="end">${L('home win chance it gave', '它给的主队胜率')}</text><text x="${X(0) + 4}" y="${Y(1) - 5}">${L('home wins', '主队实际赢球')}</text></svg>`;
    const j = D.record.joint, q = [['home', L('Home team wins', '主队赢'), 1], ['close', L('Decided by 5 or fewer', '分差不超过 5'), 1], ['rout', L('Won by 20 or more', '赢 20 分以上'), 1], ['overtime', L('Overtime', '加时'), 1], ['leader', L('Its pick leads the scoring', '它选的人得分最高'), 1], ['thirty', L('30-point games, per game', '每场 30 分人次'), 0], ['forty', L('40-point games, per game', '每场 40 分人次'), 0], ['double', L('Double-doubles, per game', '每场两双'), 0], ['triple', L('Triple-doubles, per game', '每场三双'), 0]];
    const years = ['2023', '2024', '2025', '2026', '2027'].map(y => { const s = D.record.seasons[y]; return `<tr><td>${y - 1}–${y.slice(2)}${y === '2027' ? L(' so far', ' 至今') : ''}</td><td>${s.games.toLocaleString()}</td><td>${pct(s.right / s.games, 1)}</td><td>${pct(s.line_right / s.games, 1)}</td><td>${s.margin_mae.toFixed(1)}</td><td>${s.line_margin_mae.toFixed(1)}</td></tr>`; }).join('');
    body(f).innerHTML = `<div class="xm-two"><div><p class="xm-h">${L('Said and happened, this season', '本赛季：说的和发生的')}</p>${cal}</div><div><p class="xm-h">${L(`Simulated games against real ones, ${j.games} games`, `模拟与真实的 ${j.games} 场比赛`)}</p><table><thead><tr><td></td><th>${L('said', '预测')}</th><th>${L('happened', '实际')}</th></tr></thead><tbody>${q.map(([k, t, p]) => `<tr><td>${t}</td><td>${p ? pct(j[k][0], 1) : j[k][0].toFixed(2)}</td><td>${p ? pct(j[k][1], 1) : j[k][1].toFixed(2)}</td></tr>`).join('')}</tbody></table></div></div>
      <p class="xm-h" style="margin-top:22px">${L('Against the closing betting line', '对比临场盘口')}</p><div class="xm-scroll"><table><thead><tr><th>${L('Season', '赛季')}</th><th>${L('games', '场次')}</th><th>${L('winners right', '猜中胜负')}</th><th>${L('line', '盘口')}</th><th>${L('points off', '分差误差')}</th><th>${L('line', '盘口')}</th></tr></thead><tbody>${years}</tbody></table></div>`;
  }

  // ------------------------------------------------------------------ against the market
  function drawMarket(f) {
    const W = Math.min(440, innerWidth <= 700 ? wide(f) : (wide(f) - 36) / 2), m = 40, X = p => m + p * (W - m - 12), Y = p => W - m - p * (W - m - 12), pts = D.points, id = f.pick ?? -1;
    const far = pts.map((v, i) => [i, v[3] - v[2]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 7);
    body(f).innerHTML = `<div class="xm-two"><div><svg viewBox="0 0 ${W} ${W}" role="img" aria-label="${L('Each dot is one player reaching one number of points: the market’s chance across, StatsEye’s chance up.', '每个点是一名球员得到某个分数：横轴是市场的概率，纵轴是 StatsEye 的概率。')}">${[0, .25, .5, .75, 1].map(v => `<line x1="${X(0)}" x2="${X(1)}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${X(0) - 6}" y="${Y(v) + 4}" text-anchor="end">${v * 100}%</text><text x="${X(v)}" y="${Y(0) + 18}" text-anchor="${v === 1 ? 'end' : 'middle'}">${v * 100}%</text>`).join('')}<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="var(--fg4)" stroke-dasharray="4 4"/>${pts.map((v, i) => `<circle cx="${X(v[2])}" cy="${Y(v[3])}" r="${i === id ? 7 : 5}" data-i="${i}" fill="${i === id ? 'var(--home)' : 'var(--fg)'}" fill-opacity="${i === id ? 1 : .45}" stroke="var(--bg)"/>`).join('')}<text x="${X(1)}" y="${W - 5}" text-anchor="end">${L('market', '市场')} →</text><text x="${X(0) + 6}" y="${Y(1) + 4}">↑ StatsEye</text></svg><p class="fig-note">${id < 0 ? L('Pick a dot to see whose it is.', '点一个点，看是谁。') : L(`${name(pts[id][0])}, ${pts[id][1]} points or more: market ${pct(pts[id][2])}, StatsEye ${pct(pts[id][3])}.`, `${name(pts[id][0])}得到 ${pts[id][1]} 分以上：市场 ${pct(pts[id][2])}，StatsEye ${pct(pts[id][3])}。`)}</p></div>
      <div><p class="xm-h">${L('Where they differ most', '分歧最大的地方')}</p><table><thead><tr><td></td><th>${L('market', '市场')}</th><th>StatsEye</th></tr></thead><tbody>${far.map(([i]) => `<tr><td>${name(pts[i][0])} ${pts[i][1]}+</td><td>${pct(pts[i][2])}</td><td>${pct(pts[i][3])}</td></tr>`).join('')}</tbody></table>
      <p class="xm-h" style="margin-top:18px">${L('Who wins', '谁赢')}</p><table><thead><tr><td></td><th>${L('market', '市场')}</th><th>StatsEye</th></tr></thead><tbody>${D.games.map(g => `<tr><td>${team(g.home)}</td><td>${g.market.p ? pct(g.market.p) : '—'}</td><td>${pct(g.p)}</td></tr>`).join('')}</tbody></table></div></div>`;
  }

  // ------------------------------------------------------------------ wiring
  const FIG = { 'xm-players': drawPlayers, 'xm-ask': drawAsk, 'xm-what': drawWhat, 'xm-day': drawDay, 'xm-record': drawRecord, 'xm-market': drawMarket };
  const loaded = fetch(slate.dataset.src).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { D = d; });
  function start(f, fn, follows) {
    loaded.then(() => { const go = () => { const old = document.activeElement, key = f.contains(old) && old.closest('[data-k]') ? [old.closest('[data-pick]')?.dataset.pick, old.closest('[data-k]').dataset.k] : null; fn(f); if (key && key[0]) $(`[data-pick="${key[0]}"] [data-k="${key[1]}"]`, f)?.focus({ preventScroll: true }); }; f.draw = go; go(); f.classList.add('ready'); if (follows) redraw.push(go); }).catch(() => window.figureFailed && window.figureFailed(f));
  }
  start(slate, drawSlate, true);
  for (const [id, fn] of Object.entries(FIG)) { const f = document.getElementById(id); if (f) (window.whenNear || ((_, g) => g()))(f, () => start(f, fn, ['xm-players', 'xm-ask', 'xm-what'].includes(id))); }

  let was = innerWidth, later;
  addEventListener('resize', () => { if (innerWidth === was) return; was = innerWidth; clearTimeout(later); later = setTimeout(() => document.querySelectorAll('.xm.ready').forEach(f => f.draw && f.draw()), 150); });
  document.addEventListener('click', e => {
    const f = e.target.closest('.xm'), b = e.target.closest('button');
    if (f && f.id === 'xm-market') { const c = e.target.closest('[data-i]'); if (c) { f.pick = +c.dataset.i; f.draw(); say(f, $('.fig-note', f).textContent); } return; }
    if (f && b && D) {
      const pick = b.closest('[data-pick]');
      if (pick && pick.dataset.pick === 'game') choose(b.dataset.k);
      else if (pick) { S.stat = b.dataset.k; f.draw(); }
      else if ('all' in b.dataset) { f.dataset.all = f.dataset.all === '1' ? '0' : '1'; f.draw(); $('[data-all]', f).focus({ preventScroll: true }); }
      else if ('day' in b.dataset) { day++; f.draw(); $('[data-day]', f).focus({ preventScroll: true }); say(f, $('.xm-day', f).textContent.replace(/\s+/g, ' ')); }
      else if (b.classList.contains('drop')) { conds.splice(+b.closest('.xm-cond').dataset.i, 1); f.draw(); $('[data-add] button', f).focus({ preventScroll: true }); }
      else if (b.closest('[data-add]') && conds.length < 5) {
        const g = D.games[S.game], used = conds.filter(c => c.k === 'player').map(c => c.p), free = [...g.keep[1], ...g.keep[0]].map(p => g.players.find(v => v.id === p)).filter(v => v && !used.includes(v.id)).sort((x, y) => y.pts - x.pts)[0], k = b.dataset.k;
        if (k !== 'player' && k !== 'total' && conds.some(c => c.k === k)) return;
        conds.push(k === 'win' ? { k, v: g.p > .5 ? g.home : g.away } : k === 'player' ? { k, p: free.id, s: 'pts', n: Math.max(5, Math.round(free.pts / 5) * 5) } : k === 'total' ? { k, d: '>', n: Math.round(g.total / 5) * 5 } : k === 'margin' ? { k, d: '<', n: 5 } : { k }); f.draw(); $('.xm-cond:last-child select, .xm-cond:last-child .drop', f)?.focus({ preventScroll: true });
      }
      return;
    }
    const a = e.target.closest('a.act[href^="#xm-"]');
    if (a) loaded.then(() => {
      const d = a.dataset, t = document.getElementById(a.getAttribute('href').slice(1));
      if (d.q && t) { t.next = JSON.parse(d.q); t.dataset.g = ''; }
      if (d.stat) S.stat = d.stat;
      if (d.game) choose(D.games.findIndex(g => g.home === d.game));
      if (t && t.draw && t.id !== 'xm-slate') t.draw();
    });
  });
  document.addEventListener('change', e => {
    const f = e.target.closest('#xm-ask'), s = e.target.closest('select'); if (!f || !s) return;
    const c = conds[+s.closest('.xm-cond').dataset.i], k = s.dataset.f; c[k] = k === 'n' ? +s.value : s.value;
    if (k === 's') { c.n = least[c.s]; f.draw(); $(`.xm-cond[data-i="${conds.indexOf(c)}"] [data-f="s"]`, f).focus({ preventScroll: true }); } else answer(f);
  });
})();
