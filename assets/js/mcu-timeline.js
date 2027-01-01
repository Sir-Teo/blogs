/* =========================================================================
   The MCU post: five figures over one data set.

   #mcu-tree    every reality as a line, growing with the releases. It fits the
                page: time runs right on a wide screen and down on a phone.
   #mcu-story   the whole story in twelve chapters.
   #mcu-walk    follow a storyline, a person, a title or a reality, event by event.
   #mcu-worlds  the 308 worlds that are only passed through, a dot for each.
   #mcu-loops   every link between titles, and the 46 that run backwards in time.

   assets/data/mcu-timeline.json holds names, dates and links. The descriptions
   are a second, larger file, fetched when a reader first needs one.
   ========================================================================= */
(() => {
  'use strict';
  const K = window.StoryKit, { T, t, esc, zh } = K, $ = id => document.getElementById(id), root = $('mcu-tree');
  if (!root) return;
  const go = K.links('a[data-mt]', a => act(a.dataset.mt)), comma = zh ? '，' : ', ';
  let act = () => {};
  K.load(root.dataset.src).then(D => window.inTurn ? window.inTurn(() => start(D)) : start(D)).catch(e => { console.error(e); document.querySelectorAll('figure[id^=mcu-]').forEach(f => { f.querySelectorAll('.sk-wait').forEach(n => n.remove()); window.figureFailed(f); }); });

  // One colour for each family of worlds.
  const FAM = { main: ['#b9821b', 'The main MCU'], heist: ['#dd6a1f', 'Endgame’s branches and the TVA'], tv: ['#17857b', 'Marvel Television'], what: ['#7b4bc9', 'What If…?'], fox: ['#2b62c4', 'The X-Men'], spider: ['#cf3443', 'Spider-Man'], other: ['#6d7681', 'Everyone else'] };
  const FAMILY = { 616: 'main', battle: 'main', mtv: 'tv', aosf: 'tv', aosc: 'tv', tva: 'heist', e1949: 'heist', e1970: 'heist', e2012: 'heist', e2013: 'heist', e2014: 'heist', foxa: 'fox', 10005: 'fox', worst: 'fox', x97: 'fox', 1127: 'fox', raimi: 'spider', webb: 'spider', ssu: 'spider', noir: 'spider', sv: 'spider', yf: 'spider' };
  const BY_TITLE = { eg: 'heist', egx: 'heist', l1: 'heist', l2: 'heist', dpw: 'fox', dp2: 'fox', tas: 'fox', s5: 'tv', run3: 'tv', cd2: 'tv', wi1: 'what', wi2: 'what', wi3: 'what', wiis: 'what', sv2: 'spider', nwh: 'spider', eow: 'main' };
  const ENDS = { pruned: 'Cut off by the TVA', destroyed: 'Destroyed', incursion: 'Lost when two universes met', erased: 'Erased by time travel', averted: 'Prevented', void: 'Thrown into the Void', tva: 'Watched by the TVA', once: 'Seen once', open: 'Still standing', inside: 'Inside a vision', reborn: 'Restored', collapse: 'Not seen again', fades: 'Left open', left: 'Left behind', restored: 'Closed again', unseen: 'Not seen again', merged: 'Became part of Battleworld' };
  const GONE = { pruned: 1, destroyed: 1, erased: 1, averted: 1, void: 1, incursion: 1 };

  function start(D) {
    const S = {}, E = {}, P = D.people, EV = D.events, B = D.groups, G = Object.fromEntries(B.map(b => [b.id, b])), TALE = Object.fromEntries(D.tales.map(q => [q.id, q]));
    const SRC = Object.keys(D.sources).sort((a, b) => D.sources[a][1] < D.sources[b][1] ? -1 : D.sources[a][1] > D.sources[b][1] ? 1 : 0), rank = Object.fromEntries(SRC.map((k, i) => [k, i])), DOOM = rank.dd;
    D.strands.forEach(s => { S[s.id] = s; s.ev = []; s.fam = FAMILY[s.id] || (/^w|^zom/.test(s.id) ? 'what' : 'other'); s.col = FAM[s.fam][0]; });
    EV.forEach((e, i) => { E[e.id] = e; e.n = i; e.from = []; e.rel = rank[e.src]; S[e.s].ev.push(e); });
    EV.forEach(e => (e.to || []).forEach(i => E[i].from.push(e.id)));
    D.strands.forEach(s => { s.rel = Math.min(...s.ev.map(e => e.rel)); });
    B.forEach(b => { b.rel = rank[b.src]; b.fam = BY_TITLE[b.src] || 'other'; b.col = FAM[b.fam][0]; });
    const WORLDS = D.strands.length + B.reduce((n, b) => n + b.rows.length, 0);
    const title = k => D.sources[k][0], year = k => D.sources[k][1].slice(0, 4), month = k => T(new Date(D.sources[k][1] + 'T12:00').toLocaleDateString('en-US', { month: 'short', year: 'numeric' }));

    /* Doomsday stays hidden until the reader asks. Everything below asks told() before it shows a thing. */
    let hidden = K.store.get('mt-doomsday') !== '1'; const redraw = [];
    const told = e => !hidden || e.rel < DOOM, ids = l => l.filter(i => told(E[i]));
    const fate = s => hidden && (s.fate === 'merged' || s.ev.some(e => e.sp) || s.b > D.wall) && !['unseen', 'void', 'left', 'pruned'].includes(s.fate) ? 'open' : s.fate;
    const reveal = on => { hidden = !on; K.store.set('mt-doomsday', on ? '1' : null); redraw.forEach(f => f()); };
    const lock = `<div class="mt-lock"><p class="q-say">${t('This one is Avengers: Doomsday, which opened on December 18, 2026. It gives away the whole film.')}</p><button type="button" class="q-go" data-doom>${t('Show me what happens')}</button></div>`;

    let words; const W = () => words || (words = K.load(root.dataset.text).catch(e => { words = null; throw e; }));
    // [moment|words], [who:code|words] and [title:code|words]
    const rich = (c, s) => esc(s).replace(/\[([\w-]+)(?::([\w-]+))?\|([^\]]+)\]/g, (_, a, b, w) => b ? (a === 'title' && b === 'dd' && hidden ? w : K.word(`data-${a === 'title' ? 'title' : 'who'}="${b}" class="mt-name"`, w)) : E[a] && told(E[a]) ? K.word(`data-ev="${a}" aria-expanded="false"`, `${w}<sup>${c.ev.indexOf(a) + 1}</sup>`) : w);
    const clip = e => { if (!e.pic) return ''; const v = e.pic.split('/')[0], n = D.videos && D.videos[v]; return n ? `<a class="sk-go" href="https://www.youtube.com/watch?v=${v}" target="_blank" rel="noopener">${t('Watch the clip')}</a>` : ''; };

    /* ---------------------------------------------------------- the tree */
    const tree = (() => {
      const fig = root, box = K.mount(fig, `
        <div class="mt-top"><p class="q-num" aria-hidden="true"></p><p class="q-say" role="status"></p></div>
        <div class="q-bar"><button type="button" class="q-go" data-grow>${t('Watch it grow')}</button><label class="q-slide"><span class="q-sr">${t('Show only what had been told by this release')}</span><input type="range" min="0" step="1"></label></div>
        <p class="sk-hint mt-tip">${t('Press a line or a bunch of dots to see what it is.')}</p>
        <div class="sk-pic mt-tree"></div>
        <div class="sk-chips mt-fam" role="group" aria-label="${t('Families of worlds')}">${Object.entries(FAM).map(([k, f]) => `<button type="button" data-fam="${k}" aria-pressed="false" style="--c:${f[0]}"><i></i>${t(f[1])}</button>`).join('')}</div>
        <div class="mt-read"><div class="mt-pick">${K.stepper('reality', '')}<label><span class="q-sr">${t('Jump to a reality')}</span><select class="q-pick"></select></label></div><div class="mt-about"></div></div>`);
      const q = s => box.querySelector(s), pic = q('.mt-tree'), num = q('.q-num'), say = q('.q-say'), range = q('input'), about = q('.mt-about'), pick = q('select'), grow = q('[data-grow]');
      let upto = DOOM - 1, sel = null, fam = '', hover = null, M = null, timer = 0;
      const last = () => hidden ? DOOM - 1 : DOOM, lines = () => D.strands.filter(s => told(s.ev.reduce((a, b) => a.rel < b.rel ? a : b))), bunches = () => B.filter(b => !hidden || b.rel < DOOM);
      const order = () => [...lines().filter(s => s.id !== 'battle').sort((a, b) => start0(a) - start0(b)), ...bunches()];
      const start0 = s => s.a == null ? s.ev[0].x - (s.id === '616' ? 0 : 3) : s.a;

      function layout(w) {
        const wide = w > 700, U = wide ? w - 14 : Math.round(w * 1.8), LS = wide ? 24 : Math.min(17, (w - 36) / 22.6), r = wide ? 2.7 : 2, end = hidden ? D.wall : D.end;
        const KN = [[0, 0], [62, 1.1], [300, .9], [480, 1], [545, 1.5], [end, 1.5]]; let acc = 0; const seg = KN.slice(1).map((k, i) => { const g = [KN[i][0], k[0], acc, k[1]]; acc += (k[0] - KN[i][0]) * k[1]; return g; });
        const u = x => { x = Math.max(0, Math.min(end, x)); const g = seg.find(g => x <= g[1]) || seg[seg.length - 1]; return 7 + (g[2] + (x - g[0]) * g[3]) / acc * (U - 20); };
        // Lanes: each family keeps to its own side of the main line, and a line takes the nearest free one.
        const side = { tv: [-1, -1], what: [-1, -2], heist: [1, 1], other: [1, 2], fox: [1, 4], spider: [1, 7] }, taken = {}, pos = {};
        const list = lines().filter(s => s.id !== '616' && s.id !== 'battle').map(s => { let a = u(start0(s)), b = u(Math.min(end, s.b == null ? s.ev[s.ev.length - 1].x + 3.5 : s.b)); b = Math.max(b, a + (wide ? 34 : 24)); if (b > U - 6) { b = U - 6; a = Math.min(a, b - 30); } return { s, a, b }; });
        const rankOf = { tv: 0, heist: 1, other: 2, what: 3, fox: 4, spider: 5 };
        list.sort((p, n) => (p.s.id === 'tva') - (n.s.id === 'tva') || rankOf[p.s.fam] - rankOf[n.s.fam] || p.a - n.a);
        for (const l of list) { const [d, from] = l.s.id === 'tva' ? [-1, 6] : side[l.s.fam].map(Math.abs).map((v, i) => i ? v : side[l.s.fam][0]), pad = wide ? 12 : 8; let k = Math.abs(from); while ((taken[d * k] || []).some(t => l.a - pad < t[1] && t[0] < l.b + pad)) k++; (taken[d * k] = taken[d * k] || []).push([l.a, l.b]); l.lane = d * k; pos[l.s.id] = l; }
        // Bunches hang near the moment that shows them, clear of every line and of each other.
        const C = [], clear = (a, v, R) => list.every(l => Math.abs(l.lane * LS - v) > R + 4 || a + R < l.a - 6 || l.b + 6 < a - R) && Math.abs(v) > R + 9 && C.every(c => Math.hypot(c.a - a, c.v - v) > c.R + R + 5) && a + R < U && a - R > 2 && (wide || v + R < 11.3 * LS && v - R > -11 * LS);
        const laneV = id => id === '616' ? 0 : pos[id] ? pos[id].lane * LS : 0;
        for (const b of bunches().sort((p, n) => n.rows.length - p.rows.length)) {
          const e = E[b.at], a0 = u(e.x), v0 = laneV(e.s), R = r * 1.28 * Math.sqrt(b.rows.length) + r + 1; let best = null;
          for (let da = -70; da <= 110; da += 6) for (let v = -LS * 12; v <= LS * 12; v += 5) { const c = Math.hypot(da * 1.1, v - v0) + (Math.abs(v) > LS * 11 ? 40 : 0); if ((!best || c < best[0]) && Math.hypot(da, v - v0) > R + 8 && clear(a0 + da, v, R)) best = [c, a0 + da, v]; }
          if (best) C.push({ b, a: best[1], v: best[2], R, a0, v0 });
        }
        const vs = [...list.map(l => l.lane * LS), ...C.map(c => c.v - c.R), ...C.map(c => c.v + c.R)], lo = Math.min(...vs) - (wide ? 20 : 10), hi = Math.max(...vs) + (wide ? 16 : 10), mid = wide ? -lo : 34 + (w - 34 - (lo + hi)) / 2, H = wide ? hi - lo + 26 : U + 4;
        const xy = (a, v) => wide ? [a, mid + v] : [mid + v, a], at = (a, v) => xy(a, v).map(n => +n.toFixed(1)).join(' ');
        return { w, wide, U, LS, r, u, list, C, xy, at, H, mid, laneV, end };
      }
      const bend = (m, a0, v0, a1, v1) => `M${m.at(a0, v0)}C${m.at(a0 + (a1 - a0) * .55, v0)} ${m.at(a0 + (a1 - a0) * .45, v1)} ${m.at(a1, v1)}`;
      function draw(w) {
        const m = M = layout(w || M.w), { at, xy, u } = m; let back = '', out = '', text = ''; const rm = K.room(), bends = K.room();
        for (const [x, n] of m.wide ? [[75.8, '1943'], [158.3, '1995'], [249.4, '2008'], [280, '2012'], [431.7, '2017'], [482.751, 'The Snap'], [563, '2024'], [646.7, '2026']] : [[75.8, '1943'], [158.3, '1995'], [249.4, '2008'], [345, '2015'], [482.751, 'The Snap'], [563, '2024'], [646.7, '2026']]) { const a = u(x), p = xy(a, 0); back += m.wide ? `<path d="M${p[0].toFixed(1)} 14V${m.H - 18}" stroke="#eeece9"/><text x="${p[0].toFixed(1)}" y="${m.H - 4}" text-anchor="middle">${t(n)}</text>` : `<path d="M34 ${p[1].toFixed(1)}H${w || m.w}" stroke="#eeece9"/><text x="0" y="${(p[1] + 4).toFixed(1)}">${t(n)}</text>`; if (!m.wide) rm.add(0, p[1] - 7, 50, 14); }
        for (const l of m.list) {
          const s = l.s, v = l.lane * m.LS, p = s.p && (s.p === '616' || m.list.some(q => q.s.id === s.p)), v0 = p ? m.laneV(s.p) : v, run = Math.min((l.b - l.a) * .6, 10 + Math.abs(v - v0) * .5), f = fate(s), e = xy(l.b, v), a = xy(l.a, v);
          const d = (p ? bend(m, l.a, v0, l.a + run, v) : `M${at(l.a, v)}`) + `L${at(l.b, v)}`; l.pts = [[l.a + (p ? run : 0), v], [l.b, v]]; if (p) l.pts.unshift([l.a, v0], [l.a + run / 2, (v0 + v) / 2]);
          const tip = GONE[f] ? `<path d="M${e[0] - 4} ${e[1] - 4}l8 8m0-8l-8 8" stroke="${s.col}" stroke-width="2"/>` : f === 'open' || f === 'fades' ? '' : `<circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="3.2" fill="#fff" stroke="${s.col}" stroke-width="2"/>`;
          out += `<g class="w" data-k="${s.id}" data-rel="${s.rel}" data-f="${s.fam}"><path class="ln" pathLength="1" d="${d}" fill="none" stroke="${s.col}" stroke-width="${m.wide ? 3 : 2.6}" stroke-linecap="round"/><g class="tip">${p ? '' : `<circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="3.6" fill="${s.col}"/>`}${tip}</g></g>`;
          if (m.wide) rm.add(l.a - 2, e[1] - 4, l.b - l.a + 6, 8); else rm.add(e[0] - 1.6, l.a + (p ? run : 0), 3.2, l.b - l.a - (p ? run : 0) + 4);
          if (p) for (let k = 0; k <= 24; k++) { const q = k / 24, z = 1 - q, c0 = l.a, c1 = l.a + run * .55, c2 = l.a + run * .45, c3 = l.a + run, x = z * z * z * c0 + 3 * z * z * q * c1 + 3 * z * q * q * c2 + q * q * q * c3, y = (z * z * z + 3 * z * z * q) * v0 + (3 * z * q * q + q * q * q) * v, s = Math.abs(v - v0) / 24 + 2, o = xy(x, y); bends.add(o[0] - (m.wide ? 2 : s / 2), o[1] - (m.wide ? s / 2 : 2), m.wide ? 4 : s, m.wide ? s : 4); }
        }
        for (const c of m.C) { const o = xy(c.a, c.v), n = Math.hypot(c.a - c.a0, c.v - c.v0), k = 1 - (c.R + 1) / n, a = c.a0 + (c.a - c.a0) * k, v = c.v0 + (c.v - c.v0) * k; out += `<g class="w b" data-k="${c.b.id}" data-rel="${c.b.rel}" data-f="${c.b.fam}"><path class="ln" pathLength="1" d="M${at(c.a0, c.v0)}L${at(a, v)}" fill="none" stroke="${c.b.col}" stroke-width="1.3"/><g class="tip" transform="translate(${o.map(n => n.toFixed(1))})">${K.bunch(c.b.rows.length, m.r).map((d, i) => `<circle cx="${d[0].toFixed(1)}" cy="${d[1].toFixed(1)}" r="${m.r}" fill="${c.b.col}"/>`).join('')}</g></g>`; rm.add(o[0] - c.R, o[1] - c.R, c.R * 2, c.R * 2); }
        // The main line is half as wide while half of all life is gone.
        const h = m.wide ? 4 : 3.6, A = u(0), S1 = u(E.snap.x), S2 = u(E.snapback.x), Z = m.U - 4, z = [[A, -h], [S1, -h], [S1 + 3, -h / 2], [S2 - 3, -h / 2], [S2, -h], [Z, -h], [Z, h], [S2, h], [S2 - 3, h / 2], [S1 + 3, h / 2], [S1, h], [A, h]];
        const trunk = `<g class="w main" data-k="616" data-rel="${rank.im1}" data-f="main"><path class="bar" d="M${z.map(p => at(...p)).join('L')}Z" fill="${FAM.main[0]}"/></g>`; if (m.wide) { rm.add(0, xy(0, 0)[1] - 6, m.U, 12); rm.add(8, xy(0, 0)[1] + 6, K.textWidth(T('The main MCU'), 13, 600) + 6, 14); } else rm.add(m.mid - 5, 0, 10, m.U);
        if (m.wide) { // names, where there is room for one
          const first = ['tva', 'mtv', 'foxa', '10005', 'ssu', 'sv', 'raimi', 'webb', 'x97', '828', '838', 'blade', 'e1949', 'wparty', 'zom', 'yf'], rest = m.list.map(l => l.s.id).filter(i => !first.includes(i));
          for (const id of first.concat(rest)) { const l = m.list.find(q => q.s.id === id); if (!l) continue; const n = T(l.s.short), tw = K.textWidth(n, 12) + 4, y = xy(0, l.lane * m.LS)[1], from = l.pts.length > 2 ? l.pts[2][0] : l.a, long = l.b - from > tw, on = [[from, y - 7], [from, y + 14]], spots = [...(long ? on : []), [l.b + 9, y + 4], ...(long ? [] : on), ...(l.b - from > tw * 2 ? [.25, .45, .65].map(k => [from + (l.b - from) * k, y - 7]) : []), [l.a - tw - 7, y + 4], [l.b - tw, y - 7], [l.b - tw, y + 14]], ok = ([x, yy]) => x > 0 && x + tw < m.w && rm.fits(x, yy - 10, tw, 12), put = spots.find(q => ok(q) && bends.fits(q[0] - 1, q[1] - 10, tw + 2, 12)) || spots.find(ok);
            if (put) { rm.add(put[0], put[1] - 10, tw, 12); text += `<text class="nm" data-k="${id}" data-rel="${l.s.rel}" data-f="${l.s.fam}" x="${put[0].toFixed(1)}" y="${put[1].toFixed(1)}" fill="${l.s.col}">${esc(n)}</text>`; } }
          text += `<text class="nm big" data-k="616" data-rel="0" data-f="main" x="8" y="${xy(0, 0)[1] + 18}" fill="${FAM.main[0]}">${t('The main MCU')}</text>`;
        } else for (const l of m.list.slice().sort((p, q) => q.b - q.a - p.b + p.a)) { // on a phone the names run down beside their lines
          const n = T(l.s.short), tw = K.textWidth(n, 10) + 5, x = xy(0, l.lane * m.LS)[0], from = l.pts.length > 2 ? l.pts[2][0] : l.a, spots = [0, .15, .3, .45, .6, .75, .9].map(k => [x + 3.6, from + 3 + k * Math.max(0, l.b - from - tw)]).filter(() => l.b - from > tw).concat([[x - 3.2, l.b + 7], [x - 3.2, l.a - tw - 4]]), put = spots.find(q => q[1] > 2 && q[1] + tw < m.U && rm.fits(q[0] - .8, q[1], 8.6, tw) && bends.fits(q[0], q[1], 8, tw));
          if (put) { rm.add(put[0] - .8, put[1], 8.6, tw); text += `<text class="nm side" data-k="${l.s.id}" data-rel="${l.s.rel}" data-f="${l.s.fam}" transform="translate(${put.map(v => v.toFixed(1))}) rotate(90)" fill="${l.s.col}">${esc(n)}</text>`; }
        }
        pic.innerHTML = `<svg viewBox="0 0 ${m.w} ${Math.ceil(m.H)}" height="${Math.ceil(m.H)}" role="img" aria-label="${t('Every reality as a line that leaves the main one. A list of them follows.')}"><defs><clipPath id="mt-cut"><rect x="0" y="0" width="${m.w}" height="${Math.ceil(m.H)}"/></clipPath></defs><g class="ticks">${back}</g>${out}<g clip-path="url(#mt-cut)">${trunk}</g>${text}<g class="tag"></g></svg>`;
        paint();
      }
      function paint() {
        const m = M, on = hover || sel, all = on === '616'; range.max = last(); range.value = upto; let n = 0;
        pic.querySelectorAll('[data-rel]').forEach(g => { const shown = +g.dataset.rel <= upto, hot = all ? true : on ? g.dataset.k === on : fam ? g.dataset.f === fam : true; g.classList.toggle('off', !shown); g.classList.toggle('dim', shown && !hot); });
        const x = Math.max(0, ...S['616'].ev.filter(e => e.rel <= upto).map(e => e.x)), a = upto >= DOOM - 1 ? m.U : m.u(x) + 4, rect = pic.querySelector('#mt-cut rect'); rect.setAttribute(m.wide ? 'width' : 'height', a.toFixed(0));
        for (const s of lines()) if (s.rel <= upto) n++; for (const b of bunches()) if (b.rel <= upto) n += b.rows.length;
        num.textContent = n; say.innerHTML = upto < rank.im1 ? `${t(n === 1 ? 'reality' : 'realities')}${comma}${t('before the MCU began')}` : `${t(n === 1 ? 'reality' : 'realities')}${zh ? '' : ' '}${t('by the time of')}${zh ? '' : ' '}<b>${esc(title(SRC[upto]))}</b>${comma}${esc(month(SRC[upto]))}`;
        range.setAttribute('aria-valuetext', `${title(SRC[upto])}, ${n}`);
        const tag = pic.querySelector('.tag'); tag.innerHTML = ''; const k = on && on !== '616' && where(on);
        if (k) { const nm = name(on), tw = K.textWidth(nm, 13, 500) + 14, x = Math.max(0, Math.min(m.w - tw, k[0] - tw / 2)), y = k[1] - 34 < 0 ? k[1] + 14 : k[1] - 34; tag.innerHTML = `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${tw.toFixed(1)}" height="24" rx="4" fill="#282828"/><text x="${(x + tw / 2).toFixed(1)}" y="${(y + 16.5).toFixed(1)}" text-anchor="middle" fill="#fff">${esc(nm)}</text>`; }
        box.querySelectorAll('[data-fam]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fam === fam));
      }
      const name = k => S[k] ? T(S[k].short) : T(G[k].label), where = k => { const l = M.list.find(l => l.s.id === k); if (l) { const p = l.pts[l.pts.length - 2], z = l.pts[l.pts.length - 1]; return M.xy((p[0] + z[0]) / 2, z[1]); } const c = M.C.find(c => c.b.id === k); return c && M.xy(c.a, c.v - (M.wide ? c.R - 6 : 0)); };
      function nearest(ev) {
        const r = pic.getBoundingClientRect(), x = (ev.clientX - r.left) * M.w / r.width, y = (ev.clientY - r.top) * M.w / r.width; let best = [26, null];
        const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
        for (const c of M.C) if (c.b.rel <= upto) { const p = M.xy(c.a, c.v), d = Math.hypot(p[0] - x, p[1] - y) - c.R; if (d < best[0]) best = [Math.max(0, d), c.b.id]; }
        for (const l of M.list) if (l.s.rel <= upto) for (let i = 1; i < l.pts.length; i++) { const d = seg([x, y], M.xy(...l.pts[i - 1]), M.xy(...l.pts[i])); if (d < best[0]) best = [d, l.s.id]; }
        const d = Math.abs((M.wide ? y : x) - M.xy(0, 0)[M.wide ? 1 : 0]); if (d < Math.min(8, best[0])) best = [d, '616']; return best[1];
      }
      async function choose(k, scroll) {
        sel = k; fam = ''; hover = null; const list = order(), i = list.findIndex(o => o.id === k); if (k && (S[k] || G[k]).rel > upto) upto = last(); paint(); pick.value = k || ''; q('.sk-count').textContent = k ? T(`${i + 1} of ${list.length}`) : '';
        if (!k) { about.innerHTML = `<p class="q-say">${t('Each line is a world with a story of its own. Each bunch of dots is a crowd of worlds seen in passing, one dot for each. Press any of them to see what it is.')}</p>`; return; }
        const s = S[k], b = G[k], o = s || b; about.style.setProperty('--c', o.col);
        about.innerHTML = `<h3>${esc(s ? s.name : b.label)}</h3><p class="q-label">${s ? t(ENDS[fate(s)]) : t(`${b.rows.length} ${b.rows.length === 1 ? 'world' : 'worlds'}`) + comma + esc(title(b.src))}</p><div class="mt-cols"></div>`; if (scroll) K.show(box);
        try { const w = await W(); if (sel !== k) return; const c = about.querySelector('.mt-cols'), part = (h, x) => x ? `<div><h4>${t(h)}</h4><p>${esc(x)}</p></div>` : '', n = s && s.ev.filter(told).length;
          c.innerHTML = s ? part('What it is', w.s[k][0]) + part('How it starts', w.s[k][1]) + part('How it ends', w.s[k][2]) : part('What they are', w.g[k][0]); c.classList.toggle('one', c.children.length === 1);
          c.insertAdjacentHTML('afterend', `<button type="button" class="sk-go" data-${s ? 'strand' : 'group'}="${k}">${s ? t(n === 1 ? 'Read the one moment here' : `Read the ${n} moments here`) : t(b.rows.length === 1 ? 'Meet it' : 'Meet them one by one')}</button>`);
        } catch (e) { about.querySelector('.mt-cols').textContent = T('This could not load. Check your connection and try again.'); }
      }
      function stop() { clearTimeout(timer); timer = 0; grow.textContent = T('Watch it grow'); }
      function play() { if (timer) { stop(); return; } choose(null); fam = ''; grow.textContent = T('Stop'); upto = rank.im1; paint(); const key = SRC.map((_, i) => i).filter(i => i > rank.im1 && i <= last() && (D.strands.some(s => s.rel === i) || B.some(b => b.rel === i) || D.sources[SRC[i]][2] === 'film')); let i = 0; const step = () => { if (i >= key.length) { upto = last(); paint(); stop(); return; } upto = key[i]; paint(); const big = D.strands.some(s => s.rel === key[i]) || B.some(b => b.rel === key[i]); i++; timer = setTimeout(step, big ? 620 : 150); }; timer = setTimeout(step, 900); }
      range.addEventListener('input', () => { stop(); upto = +range.value; if (sel && (S[sel] || G[sel]).rel > upto) choose(null); paint(); });
      pic.addEventListener('click', ev => { if (timer) stop(); const k = nearest(ev); choose(k === sel ? null : k); });
      pic.addEventListener('pointermove', ev => { if (ev.pointerType === 'touch' || timer) return; const k = nearest(ev); if (k !== hover) { hover = k; pic.style.cursor = k ? 'pointer' : ''; paint(); } }); pic.addEventListener('pointerleave', () => { if (hover) { hover = null; paint(); } });
      pick.addEventListener('change', () => { stop(); choose(pick.value || null); });
      box.addEventListener('click', ev => { const b = ev.target.closest(K.PRESS); if (!b) return; if ('grow' in b.dataset) play(); else if (b.dataset.fam) { stop(); const f = b.dataset.fam === fam ? '' : b.dataset.fam; if (sel) choose(null); fam = f; paint(); } else if (b.dataset.step) { stop(); const l = order(), i = l.findIndex(o => o.id === sel); choose(l[(i + +b.dataset.step + l.length + (i < 0 && b.dataset.step < 0 ? 1 : 0)) % l.length].id); } else press(b); });
      const fill = () => { const l = order(); pick.innerHTML = `<option value="">${t('Jump to a reality')}</option>` + l.map(o => `<option value="${o.id}">${esc(S[o.id] ? o.name : T(o.label) + (zh ? `（${o.rows.length}）` : ` (${o.rows.length})`))}</option>`).join(''); };
      fill(); choose0(); K.onWidth(pic, draw); function choose0() { about.innerHTML = ''; M = { w: pic.clientWidth || 358 }; M = layout(M.w); }
      draw(M.w); choose(null); redraw.push(() => { upto = last(); sel = null; fill(); draw(M.w); choose(null); });
      return { upto: k => { stop(); choose(null); upto = Math.min(last(), rank[k]); paint(); }, choose };
    })();

    /* --------------------------------------------------------- the story */
    let story; const noteOf = async id => { const e = E[id], w = await W(); return `<p class="q-label">${esc(e.d)}${comma}${esc(title(e.src))}</p><h4>${esc(e.title)}</h4><p>${esc(w.e[id])}</p><button type="button" class="sk-go" data-moment="${id}">${t('What caused it, and what came next')}</button>${clip(e)}`; };
    K.near($('mcu-story'), () => {
      story = K.reader($('mcu-story'), {
        chapters: D.chapters, key: 'mt-chapter', locked: c => hidden && !!c.sp, lock, hint: t('Press an underlined phrase to read that moment.'),
        paras: c => W().then(w => w.c[c.id].map(p => ({ html: rich(c, p) }))), art: c => window.mcuArt ? window.mcuArt(c.id) : '',
        stop: id => ({ c: S[E[id].s].col, when: E[id].d, title: E[id].title }), note: noteOf, press: b => press(b),
        end: `<button type="button" class="q-btn" data-hide>${t('Hide Doomsday again')}</button>`
      }); redraw.push(() => story.redraw()); later('story');
    });

    /* ---------------------------------------------------------- the walk */
    let walk, tab = 'tales', wide = false; const now = { k: '' };
    const stepOf = (e, more) => ({ id: e.id, w: e.s, c: S[e.s].col, name: S[e.s].name, meta: `${esc(e.d)} · ${esc(title(e.src))}`, title: e.title, ...more });
    const VIEW = {
      async tale(k) { const q = TALE[k], w = await W(), l = ids(q.s), cut = q.s.length - l.length; return { kind: t('Storyline'), title: q.n, intro: `<p>${esc(w.t[k][0])}</p>`, steps: l.map((i, n) => stepOf(E[i], { why: w.t[k][n + 1] })), first: 6, foot: cut ? `<p class="q-label mt-cut">${t(`${cut} more steps belong to Avengers: Doomsday.`)} <button type="button" class="sk-go" data-doom>${t('Show them')}</button></p>` : '' }; },
      async who(k) { const p = P[k], w = await W(), l = EV.filter(e => told(e) && e.who.includes(k)), n = new Set(l.map(e => e.s)).size; return { kind: p[3] ? t('Played by ') + esc(p[3]) : t(p[1] === 'person' ? 'Character' : p[1] === 'place' ? 'Place' : 'Object'), title: p[0], intro: `<p>${esc(w.p[k] || '')}</p><p class="q-label">${t(`${l.length} moments in ${n} ${n === 1 ? 'reality' : 'realities'}`)}</p>`, steps: l.map(e => stepOf(e)), unit: 1 }; },
      async title(k) { const s = D.sources[k], f = D.facts[k] || ['', ''], w = await W(), l = EV.filter(e => e.src === k).sort((a, b) => a.k - b.k), n = new Set(l.map(e => e.s)).size; return { kind: [month(k), f[0], f[1]].filter(Boolean).map(esc).join(' · '), title: s[0], intro: `<p>${esc(w.f[k] || '')}</p><p class="q-label">${t(`${l.length} moments in ${n} ${n === 1 ? 'reality' : 'realities'}`)}</p>`, steps: l.map(e => stepOf(e)) }; },
      async strand(k) { const s = S[k], w = await W(), l = s.ev.filter(told); return { kind: t(ENDS[fate(s)]), title: s.name, intro: `<p>${esc(w.s[k][0])}</p>`, steps: l.map(e => stepOf(e)) }; },
      async moment(id) { const e = E[id], c = ids(e.from).map(i => E[i]).sort((a, b) => (b.src !== e.src) - (a.src !== e.src) || a.i - b.i).slice(0, 5).sort((a, b) => a.x - b.x), d = ids(e.to || []).map(i => E[i]).slice(0, 7); return { kind: t('One moment, its causes and what it led to'), title: e.title, steps: [...c.map((o, i) => stepOf(o, i ? {} : { label: T('Because of') })), stepOf(e, c.length ? { label: T('This happened') } : {}), ...d.map((o, i) => stepOf(o, i ? {} : { label: T('Which led to') }))], first: 20, at: c.length }; }
    };
    const body = async (id, v) => { const e = E[id], w = await W(), here = new Set(v.steps.map(s => s.id)), to = (l, h) => { const o = ids(l).filter(i => !here.has(i)).slice(0, 5); return o.length ? `<h4>${t(h)}</h4>${o.map(i => `<button type="button" class="sk-to" data-moment="${i}">${esc(E[i].title)}<em>${esc(E[i].d)}${comma}${esc(title(E[i].src))}</em></button>`).join('')}` : ''; }, g = B.filter(b => b.at === id && (!hidden || b.rel < DOOM));
      return `<p>${esc(w.e[id])}</p>${to(e.from, 'Because of')}${to(e.to || [], 'Also leads to')}${g.length ? `<h4>${t('Worlds seen here')}</h4>${g.map(b => `<button type="button" class="sk-to" data-group="${b.id}">${esc(b.label)}<em>${t(`${b.rows.length} ${b.rows.length === 1 ? 'world' : 'worlds'}`)}</em></button>`).join('')}` : ''}${e.who.length ? `<h4>${t('Who is in it')}</h4><div class="sk-chips mt-who">${e.who.map(k => `<button type="button" data-who="${k}">${esc(P[k][0])}</button>`).join('')}</div>` : ''}${clip(e)}`; };
    async function follow(kind, k, o = {}) { try { const v = await VIEW[kind](k); if (!v.steps.length) return; now.k = kind + ':' + k; walk.view(v, o); index(); } catch (e) { console.error(e); $('mcu-walk').querySelector('.mt-path').innerHTML = `<p class="q-say">${t('This could not load. Check your connection and try again.')}</p>`; } }
    let index = () => {};
    K.near($('mcu-walk'), () => {
      const fig = $('mcu-walk'), box = K.mount(fig, `<div class="sk-find"></div><div class="q-tabs" role="group" aria-label="${t('What to follow')}">${[['tales', 'Storylines'], ['who', 'People'], ['titles', 'Films and shows'], ['worlds', 'Realities']].map(([k, n]) => `<button type="button" data-tab="${k}">${t(n)}</button>`).join('')}</div><div class="sk-index"></div><div class="mt-path"><p class="q-label">${t('Loading…')}</p></div>`);
      const seen = {}; EV.forEach(e => new Set(e.who).forEach(k => { seen[k] = (seen[k] || 0) + 1; })); const cast = Object.keys(P).filter(k => P[k][1] === 'person').sort((a, b) => (seen[b] || 0) - (seen[a] || 0)), clean = k => !hidden || EV.some(e => e.rel < DOOM && e.who.includes(k));
      walk = K.Path(box.querySelector('.mt-path'), { body, home: '616', unit: 'moments', press: b => press(b, 1) });
      const SHELF = [...new Set(SRC.map(k => D.sources[k][3]))], chip = (kind, k, n, c, more) => `<button type="button" data-${kind}="${k}" aria-pressed="${now.k === kind + ':' + k}"${c ? ` style="--c:${c}"` : ''}>${c ? '<i></i>' : ''}${esc(n)}${more ? ` <small>${more}</small>` : ''}</button>`;
      index = () => {
        box.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab)); let l = [], h = '';
        if (tab === 'tales') l = ['loki', 'stones', 'tour', 'wanda', 'spiders', ...D.tales.map(q => q.id).filter(i => !['loki', 'stones', 'tour', 'wanda', 'spiders'].includes(i))].map(k => chip('tale', k, TALE[k].n));
        else if (tab === 'who') l = cast.filter(clean).slice(0, 60).map(k => chip('who', k, P[k][0], '', seen[k]));
        else if (tab === 'worlds') l = D.strands.filter(s => s.ev.some(told)).sort((a, b) => b.n - a.n).map(s => chip('strand', s.id, s.short, s.col, s.ev.filter(told).length));
        const few = { tales: 5, who: 8, worlds: 7 }[tab];
        if (tab === 'titles') h = wide ? SHELF.map(g => `<h4>${esc(g)}</h4><div class="sk-chips">${SRC.filter(k => D.sources[k][3] === g && (k !== 'dd' || !hidden)).map(k => chip('title', k, title(k), '', year(k))).join('')}</div>`).join('') : `<div class="sk-chips">${['im1', 'av1', 'cw', 'iw', 'eg', 'l1', 'mom', 'dpw'].map(k => chip('title', k, title(k), '', year(k))).join('')}<button type="button" class="mt-more" data-wide>${t(`All ${SRC.length} titles`)}</button></div>`;
        else h = `<div class="sk-chips">${(wide ? l : l.slice(0, few)).join('')}${wide ? '' : `<button type="button" class="mt-more" data-wide>${t({ tales: `All ${D.tales.length} storylines`, who: 'More people', worlds: `All ${l.length} lines` }[tab])}</button>`}</div>`;
        box.querySelector('.sk-index').innerHTML = h;
      };
      const EN = {}; let asked = 0;                                              // a Chinese page can be searched in English too
      const ITEMS = [...D.tales.map(q => ({ n: q.n, g: 'Storyline', do: ['tale', q.id], c: 999 })), ...Object.keys(P).map(k => ({ n: P[k][0], g: P[k][1] === 'person' ? 'Character' : P[k][1] === 'place' ? 'Place' : 'Object', k: P[k][3], do: ['who', k], c: seen[k] || 0 })), ...SRC.map(k => ({ n: title(k), g: 'Title', do: ['title', k], c: 200 })), ...D.strands.map(s => ({ n: s.name, k: s.short, g: 'Reality', do: ['strand', s.id], c: 100 })), ...B.map(b => ({ n: b.label, g: 'Worlds in passing', do: ['group', b.id], c: 50 }))];
      K.finder(box.querySelector('.sk-find'), { label: 'Search a person, a film or a reality', pick: i => i.do[0] === 'group' ? press({ dataset: { group: i.do[1] } }) : follow(i.do[0], i.do[1], { scroll: 1 }),
        items: () => ITEMS.filter(i => !hidden || !(i.do[0] === 'who' && !clean(i.do[1]) || i.do[0] === 'title' && i.do[1] === 'dd' || i.do[0] === 'strand' && !S[i.do[1]].ev.some(told))),
        more: zh ? (q, again) => { if (asked || !/[a-z]{2}/.test(q)) return; asked = 1; K.load(root.dataset.src.replace('/data/zh/', '/data/')).then(D2 => { const s2 = Object.fromEntries(D2.strands.map(s => [s.id, s.name])), t2 = Object.fromEntries(D2.tales.map(s => [s.id, s.n])); ITEMS.forEach(i => { const k = i.do[1], n = { who: D2.people[k], title: D2.sources[k], strand: [s2[k]], tale: [t2[k]] }[i.do[0]]; if (n) i.key = K.plain(i.n + ' ' + n[0]); }); again(); }).catch(() => {}); } : null });
      box.addEventListener('click', ev => { const b = ev.target.closest('.q-tabs button, .sk-index button'); if (!b) return; if (b.dataset.tab) { wide = tab === b.dataset.tab ? !wide : false; tab = b.dataset.tab; index(); } else if ('wide' in b.dataset) { wide = true; index(); } else { wide = false; press(b); } });
      index(); if (!later('walk')) follow('tale', 'loki'); redraw.push(() => { index(); const [a, b] = now.k.split(':'); if (a && VIEW[a]) follow(a, b); });
    });

    /* ---------------------------------------------- the worlds in passing */
    let worlds; K.near($('mcu-worlds'), () => {
      const fig = $('mcu-worlds'), box = K.mount(fig, `<div class="mt-bunches"></div>`), grid = box.firstElementChild; let on = null, w = 0;
      const list = () => B.filter(b => !hidden || b.rel < DOOM).sort((a, b) => b.rows.length - a.rows.length);
      const tone = (b, i) => GONE[b.rows[i][2]] ? b.col : '#fff';
      const dots = (b, r, pick) => { const p = K.bunch(b.rows.length, r, 1.42), R = Math.max(r, ...p.map(q => Math.hypot(...q))) + r + 3; return `<svg viewBox="${-R} ${-R} ${2 * R} ${2 * R}" width="${2 * R}" height="${2 * R}" aria-hidden="true">${p.map((q, i) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r}" fill="${pick === i ? '#282828' : tone(b, i)}" stroke="${pick === i ? '#282828' : b.col}" stroke-width="1.6"${pick == null ? '' : ` data-w="${i}" style="cursor:pointer"`}/>`).join('')}</svg>`; };
      let most = false; const draw = () => { const l = list(), few = grid.clientWidth < 700 && !most ? 12 : l.length; grid.innerHTML = l.map((b, i) => i >= few ? '' : `<button type="button" data-b="${b.id}" aria-expanded="false"><span class="mt-dots">${dots(b, 4.6)}</span><b>${b.rows.length}</b><span>${esc(b.label)}</span><em>${esc(title(b.src))}</em></button>`).join('') + (few < l.length ? `<button type="button" class="q-btn mt-rest" data-rest>${t(`Show the ${l.length - few} smaller groups`)}</button>` : ''); };
      async function open(id, i = 0, scroll) {
        if (id && !grid.querySelector(`[data-b="${id}"]`)) { most = true; draw(); }
        const old = grid.querySelector('.mt-card'); if (old) old.remove(); grid.querySelectorAll('[aria-expanded=true]').forEach(b => b.setAttribute('aria-expanded', 'false')); if (!id) { on = null; return; } on = id; const b = G[id], btn = grid.querySelector(`[data-b="${id}"]`); btn.setAttribute('aria-expanded', 'true');
        // The card opens under the row that holds the bunch.
        const all = [...grid.querySelectorAll('[data-b]')], top = btn.offsetTop; let after = btn; for (const x of all.slice(all.indexOf(btn))) if (x.offsetTop - top < 8) after = x; else break;
        const card = document.createElement('div'); card.className = 'mt-card'; card.style.setProperty('--c', b.col); card.innerHTML = `<div class="mt-big"></div><div class="mt-say"><h3>${esc(b.label)}</h3><p class="mt-what"></p><div class="mt-one" role="status"></div>${b.rows.length > 1 ? K.stepper('world', '') : ''}<button type="button" class="sk-go" data-moment="${b.at}">${t('The moment they appear')}</button></div>`; after.after(card);
        const turn = async n => { i = (n + b.rows.length) % b.rows.length; const r = b.rows[i], big = card.querySelector('.mt-big'); big.innerHTML = dots(b, b.rows.length > 12 ? 11 : 13, i); const c = card.querySelector('.sk-count'); if (c) c.textContent = T(`${i + 1} of ${b.rows.length}`); const say = card.querySelector('.mt-one'), head = `<h4>${esc(r[0])}</h4><p class="q-label">${[r[1] && !r[0].includes(r[1]) ? esc(r[1]) : '', t(ENDS[r[2]])].filter(Boolean).join(comma)}</p>`; say.innerHTML = head; try { const x = (await W()).g[id]; if (!card.isConnected) return; card.querySelector('.mt-what').textContent = x[0]; if (b.rows[i] === r) say.innerHTML = head + `<p>${esc(x[i + 1])}</p>`; } catch (e) { say.innerHTML = head + `<p>${t('This could not load. Check your connection and try again.')}</p>`; } };
        card.addEventListener('click', ev => { const d = ev.target.closest('[data-w]'), s = ev.target.closest('[data-step]'), m = ev.target.closest('[data-moment]'); if (d) turn(+d.dataset.w); else if (s) turn(i + +s.dataset.step); else if (m) press(m); });
        turn(i); if (scroll) K.show(btn);
      }
      grid.addEventListener('click', ev => { if (ev.target.closest('[data-rest]')) { const k = on; most = true; on = null; draw(); if (k) open(k); return; } const b = ev.target.closest('[data-b]'); if (b) open(b.dataset.b === on ? null : b.dataset.b); });
      draw(); worlds = { open }; K.onWidth(grid, () => { if (w++ && on) { const k = on; open(null); open(k); } }); redraw.push(() => { on = null; draw(); }); later('worlds');
    });

    /* -------------------------------------------- causes that come second */
    let loops; K.near($('mcu-loops'), () => {
      const fig = $('mcu-loops'), all = [], back = []; EV.forEach(e => (e.to || []).forEach(i => { const o = E[i]; if (!told(e) || !told(o)) return; if (o.x < e.x) back.push([e, o]); else if (o.src !== e.src) all.push([e, o]); })); back.sort((a, b) => a[1].x - b[1].x || a[0].x - b[0].x);
      const box = K.mount(fig, `<div class="sk-pic mt-arcs"></div><div class="mt-pair" role="status"></div><div class="q-bar">${K.stepper('loop', '')}</div>`), pic = box.firstElementChild, say = box.querySelector('.mt-pair'), num = box.querySelector('.sk-count'); let i = Math.max(0, back.findIndex(p => p[0].id === 'msm_stab')), M;
      function draw(w) {
        const wide = w > 700, U = wide ? w : 560, half = wide ? 190 : w / 2 - 14, X = x => 8 + x / D.wall * (U - 16), far = X(back.reduce((m, p) => Math.max(m, p[0].x - p[1].x), 0)) - 8, mid = wide ? 206 : w / 2, low = wide ? 176 : half;
        const arc = (a, b, s, lim) => { const p = X(a.x), q = X(b.x), h = s * Math.min(lim, 8 + Math.abs(q - p) / far * lim * (s > 0 ? 1 : .96)), k = .5523; return wide ? `M${p.toFixed(1)} ${mid}C${p.toFixed(1)} ${(mid + h * 1.33).toFixed(1)} ${q.toFixed(1)} ${(mid + h * 1.33).toFixed(1)} ${q.toFixed(1)} ${mid}` : `M${mid} ${p.toFixed(1)}C${(mid + h * 1.33).toFixed(1)} ${p.toFixed(1)} ${(mid + h * 1.33).toFixed(1)} ${q.toFixed(1)} ${mid} ${q.toFixed(1)}`; };
        M = { X, wide, mid, low, w, arc }; const H = wide ? mid + low + 8 : U, tick = [[75.8, '1943'], [158.3, '1995'], [280, '2012'], [482.7, '2018'], [563, '2024'], [690, '2028']].map(([x, n]) => wide ? `<text x="${X(x).toFixed(1)}" y="${mid + 17}" text-anchor="middle" class="halo">${n}</text>` : `<text x="${mid - 9}" y="${(X(x) + 4).toFixed(1)}" text-anchor="end" class="halo">${n}</text>`).join('');
        pic.innerHTML = `<svg viewBox="0 0 ${w} ${H}" height="${H}" role="img" aria-label="${t(`${all.length} grey arcs run forwards in time, from a cause to its effect. ${back.length} orange ones run backwards.`)}">${[0, 1, 2, 3, 4, 5].map(n => `<path d="${all.filter((_, i) => i % 6 === n).map(p => arc(p[0], p[1], -1, half * .92)).join('')}" fill="none" stroke="#282828" stroke-opacity=".1"/>`).join('')}<g class="bk">${back.map((p, n) => `<path data-n="${n}" d="${arc(p[0], p[1], 1, low * .92)}" fill="none" stroke="#dd6a1f" stroke-width="1.5"/>`).join('')}</g><path d="${wide ? `M0 ${mid}H${w}` : `M${mid} 0V${U}`}" stroke="${FAM.main[0]}" stroke-width="4"/>${tick}<text x="${wide ? 0 : 0}" y="${wide ? 16 : 14}" class="k">${t('Cause, then effect')}</text><text x="${w}" y="${wide ? H - 6 : 14}" text-anchor="end" class="two">${t('Effect, then cause')}</text><g class="on"></g></svg>`; mark();
      }
      function mark() { const [e, o] = back[i], g = pic.querySelector('.on'), at = x => M.wide ? `cx="${M.X(x).toFixed(1)}" cy="${M.mid}"` : `cx="${M.mid}" cy="${M.X(x).toFixed(1)}"`; pic.querySelector('.bk').setAttribute('opacity', '.38'); g.innerHTML = `<path d="${M.arc(e, o, 1, M.low * .92)}" fill="none" stroke="#c2500a" stroke-width="3.5"/><circle ${at(e.x)} r="6" fill="#fff" stroke="#c2500a" stroke-width="3"/><circle ${at(o.x)} r="6.5" fill="#c2500a"/>`; }
      function turn(n) { i = (n + back.length) % back.length; const [e, o] = back[i], half = (h, x) => `<button type="button" data-moment="${x.id}"><em>${t(h)}</em><b>${esc(x.d)}</b><span>${esc(x.title)}</span></button>`; num.textContent = T(`${i + 1} of ${back.length}`); say.innerHTML = half('The cause', e) + `<svg viewBox="0 0 60 24" width="60" height="24" aria-hidden="true" fill="none" stroke="#c2500a" stroke-width="2.4" stroke-linecap="round"><path d="M3 5C18 22 40 22 55 8M46 8h10v9"/></svg>` + half('Its effect, earlier', o); mark(); }
      pic.addEventListener('click', ev => { const r = pic.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; let best = [34, -1]; pic.querySelectorAll('.bk path').forEach((p, n) => { const L = p.getTotalLength ? p.getTotalLength() : 0; for (let k = 0; k <= L; k += 7) { const q = p.getPointAtLength(k), d = Math.hypot(q.x * r.width / M.w - x, q.y * r.width / M.w - y); if (d < best[0]) best = [d, n]; } }); if (best[1] >= 0) turn(best[1]); });
      box.addEventListener('click', ev => { const b = ev.target.closest(K.PRESS); if (b) b.dataset.step ? turn(i + +b.dataset.step) : press(b); });
      M = null; K.onWidth(pic, draw); if (!M) draw(pic.clientWidth || 358); turn(i); loops = { to: (a, b) => { const n = back.findIndex(p => p[0].id === a && (!b || p[1].id === b)); if (n >= 0) turn(n); } }; later('loops');
    });

    /* -------------------------------------------------- links and buttons */
    const queue = {}; function later(k) { const f = queue[k]; delete queue[k]; if (f) { f(); return true; } return false; }
    const when = (k, have, fn) => { const f = $('mcu-' + k); if (have) fn(); else { queue[k] = fn; } K.show(f, 70); };
    function press(b, inside) {
      const d = b.dataset;
      if ('doom' in d) reveal(true); else if ('hide' in d) { reveal(false); K.show($('mcu-story'), 70); }
      else if (d.group) when('worlds', worlds, () => worlds.open(d.group, 0, 1));
      else for (const k of ['tale', 'who', 'title', 'strand', 'moment']) if (d[k]) { const near = b.closest && b.closest('#mcu-walk'), run = () => follow(k, d[k], inside ? { keep: 1, scroll: 1 } : { scroll: !near }); if (near) run(); else when('walk', walk, run); break; }
    }
    act = m => {
      const [k, v] = m.split(':'), tabTo = n => when('walk', walk, () => { tab = n; wide = true; index(); if (!now.k) follow('tale', 'loki'); });
      if (k === 'story') when('story', story, () => story.go(v)); else if (k === 'tales' || k === 'titles' || k === 'worlds') tabTo(k); else if (k === 'group') press({ dataset: { group: v } }); else if (k === 'told') { tree.upto(v); K.show(root, 70); } else if (k === 'web') K.show($('mcu-loops'), 70); else if (k === 'loop') when('loops', loops, () => loops.to(...v.split('|'))); else press({ dataset: { [k === 'follow' ? 'who' : k]: v } });
    };
    go();
  }
})();
