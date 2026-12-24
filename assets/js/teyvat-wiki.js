(() => {
  'use strict';
  const fig = document.getElementById('teyvat-wiki');
  if (!fig) return;
  const box = fig.querySelector('.tw');
  const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const plain = v => v.normalize('NFD').replace(/[\u0300-\u036f'’".-]/g, '').toLowerCase();
  const load = async url => { const r = await fetch(url); if (!r.ok) throw Error(r.status + ' ' + url); return r.json(); };
  const LANES = { world: ['The whole world', '#e9dfc4'], mondstadt: ['Mondstadt', '#70f2d2'], liyue: ['Liyue', '#ffd077'], inazuma: ['Inazuma', '#d0a6ff'], sumeru: ['Sumeru', '#bcf18c'], fontaine: ['Fontaine', '#81d6ff'], natlan: ['Natlan', '#ff9872'], nodkrai: ['Nod-Krai', '#f1b8df'], snezhnaya: ['Snezhnaya', '#bfeaff'], khaenriah: ["Khaenri'ah", '#c9b6a4'] };
  const ORDER = Object.keys(LANES), REGION = ['mondstadt', 'liyue', 'inazuma', 'sumeru', 'fontaine', 'natlan', 'nodkrai', 'snezhnaya'];
  const TYPES = { person: ['People', 'Person'], god: ['Gods and dragons', 'God or great power'], group: ['Groups', 'Group'], place: ['Places', 'Place'], idea: ['Ideas and events', 'Idea'], people: ['Kinds of beings', 'Kind of being'], thing: ['Things', 'Thing'] };
  const LEVELS = [[3, 'Turning points'], [2, 'Main events'], [1, 'Everything']];
  const svg = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = { back: svg('<path d="M15 5l-7 7 7 7"/>'), next: svg('<path d="M9 5l7 7-7 7"/>'), close: svg('<path d="M6 6l12 12M18 6L6 18"/>'), big: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'), find: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/>'), link: svg('<path d="M10 14l4-4m-7 0L4 13a5 5 0 007 7l3-3m-4-10l3-3a5 5 0 017 7l-3 3"/>') };
  const failed = e => { console.error(e); box.hidden = true; if (window.figureFailed) window.figureFailed(fig); };

  Promise.all([load(fig.dataset.src), load(fig.dataset.words)]).then(start).catch(failed);

  function start([D, W]) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const EN = Object.fromEntries(D.entries.map(e => [e.id, e])), EV = D.events, E = Object.fromEntries(EV.map((e, i) => (e.n = i, e.from = [], [e.id, e]))), CH = D.chapters, C = Object.fromEntries(CH.map((c, i) => (c.n = i, [c.id, c])));
    for (const e of EV) for (const t of e.to) E[t].from.push(e.id);
    for (const e of D.entries) { e.back = new Set(); e.ev = []; e.key = plain([e.name, ...(e.aka || []), ...(e.en ? [e.en] : [])].join(' ')); }
    for (const e of EV) for (const w of e.who) EN[w].ev.push(e.id);
    for (const e of D.entries) for (const m of (W.entries[e.id].body + JSON.stringify(W.entries[e.id].facts)).matchAll(/\[\[([\w-]+)/g)) if (EN[m[1]] && m[1] !== e.id) EN[m[1]].back.add(e.id);
    let Q = null;                                                             // the quest recaps come from the atlas below and load when needed
    const quests = async () => Q || (Q = await load(fig.dataset.quests).then(d => Object.fromEntries(d.stories.map(s => [s.ids[0], s]))));
    const st = { view: 'story', at: { k: 'chapter', id: '' }, lvl: 3, trail: [], lane: '', type: '', land: '', term: '' };

    box.innerHTML = `
      <div class="tw-top">
        <div class="tw-tabs" role="group" aria-label="Ways to read">${[['story', 'Story'], ['time', 'Timeline'], ['wiki', 'Wiki']].map(([k, t]) => `<button type="button" data-view="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
        <div class="tw-find"><label>${I.find}<input type="search" placeholder="Search people, places, events" aria-label="Search the wiki" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="tw-hits"></label><div class="tw-hits" id="tw-hits" tabindex="-1" role="listbox" aria-label="Results" hidden></div></div>
        <button type="button" class="tw-sq" data-act="big" aria-label="Full screen">${I.big}</button>
      </div>
      <div class="tw-body">
        <div class="tw-time">
          <div class="tw-bar"><div class="tw-seg" role="group" aria-label="How much to show">${LEVELS.map(([n, t]) => `<button type="button" data-lvl="${n}">${t}</button>`).join('')}</div><select class="tw-pick" aria-label="Follow one nation"><option value="">All nations</option>${ORDER.slice(1).map(l => `<option value="${l}">${LANES[l][0]}</option>`).join('')}</select><span class="tw-hint"></span></div>
          <div class="tw-scroll" tabindex="0" role="region" aria-label="Timeline of Teyvat, one row for each nation"><div class="tw-chart"></div></div>
          <div class="tw-mini" aria-hidden="true"></div>
        </div>
        <div class="tw-dir" hidden></div>
        <div class="tw-read" role="region" aria-label="Reading" tabindex="-1"><div class="tw-nav"></div><div class="tw-page" tabindex="0"></div></div>
      </div><div class="tw-tip" hidden></div>`;
    const $ = s => box.querySelector(s), chart = $('.tw-chart'), scroll = $('.tw-scroll'), page = $('.tw-page'), nav = $('.tw-nav'), read = $('.tw-read'), dir = $('.tw-dir'), mini = $('.tw-mini'), input = $('.tw-find input'), hits = $('.tw-hits'), tip = $('.tw-tip');
    const narrow = () => box.clientWidth < 760;

    // Where the reader stopped: the chapter and how far down it.
    const kept = { id: '', top: 0 }; try { Object.assign(kept, JSON.parse(localStorage.getItem('teyvat-place'))); } catch (e) { /* private mode */ } if (!C[kept.id]) kept.id = '';
    const keep = () => { if (st.at.k !== 'chapter' || !st.at.id) return; kept.id = st.at.id; kept.top = page.scrollTop; try { localStorage.setItem('teyvat-place', JSON.stringify(kept)); } catch (e) { /* private mode */ } };

    /* ---- pieces of text ---- */
    const face = (e, c = '') => e.face != null ? `<span class="ty-face ${c}" aria-hidden="true" style="--px:${e.face % 12 * 100 / 11}%;--py:${Math.floor(e.face / 12) * 10}%"></span>` : `<span class="tw-sig ${c}" aria-hidden="true" style="--tone:${LANES[e.land][1]}">${esc([...e.name.replace(/^The /, '')][0])}</span>`;
    // [[entry|words]] opens an article. [event:id|words] shows an event, with its number in the chapter.
    const rich = (t, at = '', num) => esc(t)
      .replace(/\[\[([\w-]+)(?:\|([^\]]+))?\]\]/g, (_, i, w) => i === at || !EN[i] ? w || (EN[i] ? esc(EN[i].name) : i) : `<a class="tw-a" href="#wiki-${i}" data-go="entry:${i}">${w || esc(EN[i].name)}</a>`)
      .replace(/\[event:([\w-]+)\|([^\]]+)\]/g, (_, i, w) => `<a class="tw-e" href="#event-${i}" data-go="event:${i}">${w}${num ? `<sup>${num.indexOf(i) + 1}</sup>` : ''}</a>`);
    const paras = (t, at, num) => t.split('~~').map(p => `<p>${rich(p, at, num)}</p>`).join('');
    const chips = ids => `<div class="tw-chips">${ids.map(i => `<button type="button" data-go="entry:${i}">${face(EN[i])}${esc(EN[i].name)}</button>`).join('')}</div>`;
    const lanes = e => e.lanes.map(l => `<span class="tw-lane" style="--tone:${LANES[l][1]}">${LANES[l][0]}</span>`).join('');
    const evRow = (i, n) => { const e = E[i]; return `<li><button type="button" data-go="event:${i}" style="--tone:${LANES[e.lanes[0]][1]}">${n ? `<i>${n}</i>` : '<i class="tw-dot"></i>'}<span><b>${esc(e.title)}</b><em>${esc(e.when)}</em></span></button></li>`; };
    const told = ids => ids.length ? `<h3>Told in the game</h3><ul class="tw-told">${ids.map(i => `<li><button type="button" data-go="quest:${i}">${esc(D.told[i] || i)}</button></li>`).join('')}</ul>` : '';
    const src = l => `<p class="tw-src">Written in my own words after reading ${l.length === 1 ? 'this page' : 'these pages'} of the Genshin Impact Wiki: ${l.map(p => `<a href="https://genshin-impact.fandom.com/wiki/${encodeURIComponent(p.replace(/ /g, '_'))}" target="_blank" rel="noopener">${esc(p)}</a>`).join(', ')}.</p>`;

    /* ---- pages ---- */
    const P = {
      chapter(id) {
        if (!id) return { name: 'The whole story', html: `<h2>${esc(D.story[0])}</h2>${D.story.slice(1).map(p => paras(p)).join('')}${kept.id ? `<button type="button" class="tw-next" data-act="resume"><em>Continue with chapter ${C[kept.id].n + 1}</em>${esc(C[kept.id].title)} ${I.next}</button>` : `<button type="button" class="tw-next" data-go="chapter:${CH[0].id}"><em>Start</em>${esc(CH[0].title)} ${I.next}</button>`}<ol class="tw-toc">${CH.map((c, i) => `<li><button type="button" data-go="chapter:${c.id}"><i>${i + 1}</i><span><b>${esc(c.title)}</b><em>${esc(c.when)}</em></span></button></li>`).join('')}</ol>` };
        const c = C[id], next = CH[c.n + 1];
        return { name: `Chapter ${c.n + 1} of ${CH.length}`, html: `<div class="tw-banner" style="--bx:${c.pic % 2 * 100}%;--by:${Math.floor(c.pic / 2) * 100 / 3}%"></div><div class="tw-meta">Chapter ${c.n + 1} · ${esc(c.when)}</div><h2>${esc(c.title)}</h2>${W.chapters[id].map(p => `<p>${rich(p, '', c.ev)}</p>`).join('')}
          <details class="tw-in"${narrow() ? ' open' : ''}><summary>The ${c.ev.length} events in this chapter</summary><ol class="tw-evs">${c.ev.map((i, n) => evRow(i, n + 1)).join('')}</ol></details>
          ${next ? `<button type="button" class="tw-next" data-go="chapter:${next.id}"><em>Next</em>${esc(next.title)} ${I.next}</button>` : `<button type="button" class="tw-next" data-view="wiki"><em>That is the story so far</em>Look things up in the wiki ${I.next}</button>`}` };
      },
      event(id) {
        const e = E[id], w = W.events[id], c = CH.filter(c => c.ev.includes(id)), era = D.eras[e.era];
        return { name: era.name, html: `<div class="tw-meta">${esc(e.when)}</div><h2>${esc(e.title)}</h2><div class="tw-lanes">${lanes(e)}</div>${paras(w.text)}
          ${e.sure === 'inferred' ? '<p class="tw-note">The game hints at this and never says it outright.</p>' : e.sure === 'disputed' ? '<p class="tw-note">Accounts of this inside the game disagree.</p>' : ''}
          ${e.from.length ? `<h3>Why it happened</h3><ul class="tw-evs">${e.from.map(i => evRow(i)).join('')}</ul>` : ''}${e.to.length ? `<h3>What it led to</h3><ul class="tw-evs">${e.to.map(i => evRow(i)).join('')}</ul>` : ''}
          ${e.who.length ? `<h3>Who and what</h3>${chips(e.who)}` : ''}${told(w.told)}${c.length ? `<h3>In the story</h3><ul class="tw-told">${c.map(c => `<li><button type="button" data-go="chapter:${c.id}">Chapter ${c.n + 1}, ${esc(c.title)}</button></li>`).join('')}</ul>` : ''}${src(w.src)}` };
      },
      entry(id) {
        const e = EN[id], w = W.entries[id], back = [...e.back].sort((a, b) => EN[b].back.size - EN[a].back.size), more = back.length - 12;
        return { name: 'Wiki', html: `<div class="tw-head">${face(e, 'tw-big')}<div><div class="tw-meta">${TYPES[e.type][1]} · ${LANES[e.land][0]}</div><h2>${esc(e.name)}</h2></div></div>
          <p class="tw-one">${rich(e.one, id)}</p>
          <dl class="tw-facts">${e.aka && e.aka.length ? `<div><dt>Also called</dt><dd>${e.aka.map(esc).join(', ')}</dd></div>` : ''}${w.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${rich(v, id)}</dd></div>`).join('')}</dl>
          ${paras(w.body, id)}
          ${REGION.includes(id.replace('-', '')) || id === 'khaenriah' ? `<button type="button" class="tw-next" data-lane="${id.replace('-', '')}"><em>Timeline</em>The history of ${esc(e.name)} ${I.next}</button>` : ''}
          ${e.ev.length ? `<h3>On the timeline</h3><ul class="tw-evs">${e.ev.map(i => evRow(i)).join('')}</ul>` : ''}${told(w.told)}
          ${back.length ? `<h3>Pages that mention ${esc(e.name)}</h3>${chips(back.slice(0, 12))}${more > 0 ? `<details class="tw-in"><summary>${more} more</summary>${chips(back.slice(12))}</details>` : ''}` : ''}${src(w.src)}` };
      },
      quest(id) {
        if (!Q) return { name: 'Quest', html: `<h2>${esc(D.told[id])}</h2><p>This quest could not be loaded. Check your connection and open it again.</p>` };
        const s = Q[id], who = D.entries.filter(e => W.entries[e.id].told.includes(id)).slice(0, 14).map(e => e.id), ev = EV.filter(e => W.events[e.id].told.includes(id)).map(e => e.id);
        return { name: 'Quest', html: `<div class="tw-meta">${esc(s.kind === 'Journey' ? 'Main story' : s.kind === 'Event' ? 'Limited event' : s.kind === 'History' ? 'History' : s.kind + ' story')} · ${LANES[REGION[s.r]][0]}</div><h2>${esc(s.title)}</h2>${paras(s.body)}
          ${ev.length ? `<h3>On the timeline</h3><ul class="tw-evs">${ev.map(i => evRow(i)).join('')}</ul>` : ''}${who.length ? `<h3>Who and what</h3>${chips(who)}` : ''}<p class="tw-src"><a href="#teyvat-${id}">Open this quest in the atlas</a> for its sources and the quests around it.</p>` };
      },
      home() {
        const start = D.start.filter(i => EN[i]);
        return { name: 'Wiki', html: `<h2>The wiki</h2><p>${D.entries.length} articles about the people, gods, places and ideas of Teyvat, each short enough to read in a minute or two. Every underlined name is a link.</p><h3>Good places to start</h3><div class="tw-cards">${start.map(i => `<button type="button" data-go="entry:${i}">${face(EN[i], 'tw-mid')}<span><b>${esc(EN[i].name)}</b><em>${rich(EN[i].one).replace(/<[^>]+>/g, '')}</em></span></button>`).join('')}</div>` };
      }
    };

    /* ---- the chart: one row for each nation, time to the right, equal space for each event ---- */
    let X = {}, total = 1, shown = [], eraX = [];
    let RH = 58, CW = 200, LN = ORDER; const row = l => Math.max(0, LN.indexOf(l)), TOP = 46, LEFT = 104;
    const chapter = () => st.view === 'story' && C[st.at.k === 'chapter' ? st.at.id : (st.trail.findLast(t => t.k === 'chapter') || {}).id];
    function drawChart() {
      const c = chapter(), on = c ? new Set(c.ev) : null, sel = st.at.k === 'event' ? st.at.id : null;
      const near = sel ? new Set([sel, ...E[sel].from, ...E[sel].to]) : null;
      // Beside a chapter the chart is a storyboard: only its events, only the rows they need, with room for faces and the first lines.
      const board = !!c && !narrow(); box.classList.toggle('board', board);
      shown = EV.filter(e => board ? on.has(e.id) || (near && near.has(e.id)) : (st.lane && !c ? e.lanes.includes(st.lane) : e.imp >= st.lvl) || (on && on.has(e.id)) || (near && near.has(e.id)));
      LN = board ? ORDER.filter(l => shown.some(e => e.lanes[0] === l)) : ORDER; CW = board ? 236 : 200;
      if (!narrow()) RH = Math.max(board ? 122 : 56, Math.min(board ? 340 : 66, Math.floor((scroll.clientHeight - TOP - 4) / LN.length)));
      chart.style.setProperty('--cw', CW + 'px'); chart.style.setProperty('--ln', Math.max(0, Math.floor((RH - (RH > 170 ? 134 : 86)) / 18)));
      chart.style.setProperty('--rh', RH + 'px');
      const key = shown.map(e => e.n).join() + narrow() + board + RH;
      if (chart.dataset.key !== key) {
        chart.dataset.key = key;
        if (narrow()) {
          let era = -1;
          chart.style.width = chart.style.height = '';
          chart.innerHTML = shown.map(e => `${e.era !== era ? `<h3 aria-level="2" data-era="${era = e.era}">${esc(D.eras[era].name)}<em>${esc(D.eras[era].when)}</em></h3>` : ''}${card(e)}`).join('');
        } else {
          const last = {}; let x = LEFT + 14, prev = -1; X = {}; eraX = [];
          for (const e of shown) {
            if (e.era !== prev) { x = Math.max(x, ...Object.values(last)) + 22; eraX.push([e.era, x - 14]); prev = e.era; }
            x = Math.max(x + 22, last[e.lanes[0]] || 0); X[e.id] = x; last[e.lanes[0]] = x + CW + 12;
          }
          total = Math.max(...Object.values(last)) + 40;
          chart.style.width = total + 'px'; chart.style.height = TOP + RH * LN.length + 'px';
          const y = l => TOP + row(l) * RH + RH / 2;
          chart.innerHTML = eraX.map(([n, a], i) => `<div class="tw-era${i % 2 ? ' odd' : ''}" style="left:${a}px;width:${(eraX[i + 1] ? eraX[i + 1][1] : total) - a}px"><span><b>${esc(D.eras[n].name)}</b>${esc(D.eras[n].when)}</span></div>`).join('')
            + `<svg class="tw-lines" width="${total}" height="${TOP + RH * LN.length}" aria-hidden="true">${LN.map(l => `<path d="M0 ${y(l)}H${total}" stroke="${LANES[l][1]}" opacity=".2"/>`).join('')}${shown.map(e => e.lanes.slice(1).filter(l => LN.includes(l)).map(l => `<path d="M${X[e.id] + 10} ${y(e.lanes[0])}V${y(l)}" stroke="${LANES[l][1]}" opacity=".55"/><circle cx="${X[e.id] + 10}" cy="${y(l)}" r="4" fill="${LANES[l][1]}"/>`).join('')).join('')}<g class="tw-why"></g></svg>`
            + `<div class="tw-names">${LN.map(l => `<button type="button" data-lane="${l}" aria-pressed="false" title="Only ${LANES[l][0]}" style="--tone:${LANES[l][1]}">${LANES[l][0]}</button>`).join('')}</div>` + shown.map(e => card(e, `left:${X[e.id]}px;top:${TOP + row(e.lanes[0]) * RH + 4}px;`, board && RH > 90)).join('');
          drawMini();
        }
      }
      for (const b of chart.querySelectorAll('.tw-ev')) {
        const i = b.dataset.go.slice(6), n = c ? c.ev.indexOf(i) : -1;
        b.classList.toggle('dim', near ? !near.has(i) : on ? !on.has(i) : false);
        b.classList.toggle('on', i === sel); if (i === sel) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
        b.querySelector('i').textContent = n < 0 ? '' : n + 1;
      }
      arrows(sel);
      box.querySelectorAll('button[data-lane]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lane === st.lane && !c)); $('.tw-pick').value = st.lane;
      $('.tw-hint').textContent = sel ? 'Dashed lines come from its causes. Solid lines lead to its effects.' : c ? 'The numbers match the text.' : (st.lane ? `All ${shown.length} events that involve ${LANES[st.lane][0]}. ` : '') + 'Pick an event to see its causes and effects. A dot marks another nation it involves.';
      box.querySelectorAll('[data-lvl]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.lvl === st.lvl && (!st.lane || !!c)));
    }
    const card = (e, s = '', more) => `<button type="button" class="tw-ev i${e.imp}" data-go="event:${e.id}" style="${s}--tone:${LANES[e.lanes[0]][1]}"><i></i><b>${esc(e.title)}</b><span><u>${LANES[e.lanes[0]][0]}</u> ${esc(e.when)}</span>${more ? `${RH > 170 ? `<span class="tw-who">${e.who.map(w => EN[w]).filter(w => w && w.face != null).slice(0, 6).map(w => face(w)).join('')}</span>` : ''}<span class="tw-first">${rich(W.events[e.id].text).replace(/<[^>]+>/g, '')}</span>` : ''}</button>`;
    function arrows(sel, hover) {
      const g = chart.querySelector('.tw-why'); if (!g) return;
      const y = e => TOP + row(e.lanes[0]) * RH + RH / 2, out = [];
      const line = (a, b, cause) => { if (!(a in X) || !(b in X)) return; const x1 = X[a] + CW, x2 = X[b], y1 = y(E[a]), y2 = y(E[b]), m = Math.max(26, Math.min(160, Math.abs(x2 - x1) / 2)), dash = cause ? 'stroke-dasharray="5 5"' : '';
        if (x2 < x1 + 24 && y1 !== y2) { const q = y2 > y1 ? 1 : -1, h = RH / 2 - 4, a1 = X[a] + CW / 2, b1 = X[b] + CW / 2, v = y1 + q * h, w = y2 - q * h; out.push(`<path d="M${a1} ${v}C${a1} ${(v + w) / 2} ${b1} ${(v + w) / 2} ${b1} ${w - q * 3}" ${dash}/><path d="M${b1 - 5} ${w - q * 8}L${b1} ${w - q}L${b1 + 5} ${w - q * 8}"/>`); return; }
        if (x2 > x1 + 40) { const q = y2 > y1 ? 1 : -1, v = y2 - (y1 === y2 ? 1 : q) * RH / 2; out.push(`<path d="M${x1} ${y1}h4V${v}H${x2 - 8}V${y2}h4" stroke-linejoin="round" ${dash}/><path d="M${x2 - 7} ${y2 - 4}L${x2 - 2} ${y2}L${x2 - 7} ${y2 + 4}"/>`); return; }
        out.push(`<path d="M${x1} ${y1}C${x1 + m} ${y1} ${x2 - m} ${y2} ${x2 - 5} ${y2}" ${dash}/><path d="M${x2 - 9} ${y2 - 5}L${x2 - 2} ${y2}L${x2 - 9} ${y2 + 5}" />`); };
      const at = hover || sel; if (at) { E[at].from.forEach(i => line(i, at, 1)); E[at].to.forEach(i => line(at, i)); }
      else { const c = chapter(); if (c) for (const i of c.ev) E[i].to.filter(t => c.ev.includes(t)).forEach(t => line(i, t)); }
      g.innerHTML = out.join('');
    }
    function drawMini() {
      const k = 100 / total, wide = (n, i) => ((eraX[i + 1] ? eraX[i + 1][1] : total) - eraX[i][1]) / total * mini.clientWidth > D.eras[n].short.replace(/[\u3400-\u9fff]/g, 'xx').length * 6.2 + 8;
      mini.innerHTML = eraX.map(([n, a], i) => `<button type="button" tabindex="-1" data-x="${a}" title="${esc(D.eras[n].name)}" class="${i % 2 ? 'odd' : ''}" style="left:${a * k}%;width:${((eraX[i + 1] ? eraX[i + 1][1] : total) - a) * k}%"><span>${wide(n, i) ? esc(D.eras[n].short) : ''}</span></button>`).join('') + shown.map(e => `<i style="left:${X[e.id] * k}%;top:${22 + ORDER.indexOf(e.lanes[0]) * 2.6}px;background:${LANES[e.lanes[0]][1]}"></i>`).join('') + '<u></u>';
      markMini();
    }
    function markMini() { const u = mini.querySelector('u'); if (u) { u.style.left = scroll.scrollLeft / total * 100 + '%'; u.style.width = Math.min(100, scroll.clientWidth / total * 100) + '%'; } }
    function reveal(ids, far) {
      if (narrow()) { const b = chart.querySelector(`[data-go="event:${ids[0]}"]`); if (b && st.view === 'time') scroll.scrollTop = b.offsetTop - 60; return; }
      const xs = ids.filter(i => i in X).map(i => X[i]); if (!xs.length) return;
      const a = Math.min(...xs) - LEFT - 20, b = Math.max(...xs) + CW + 20, w = scroll.clientWidth, y = TOP + row(E[ids[0]].lanes[0]) * RH;
      scroll.scrollTo({ left: b - a < w ? (a + b + LEFT - w) / 2 - LEFT / 2 : a, top: y < scroll.scrollTop + TOP || y + RH > scroll.scrollTop + scroll.clientHeight ? y - scroll.clientHeight / 2 : scroll.scrollTop, behavior: calm || far ? 'auto' : 'smooth' });
    }

    // While a chapter is read, the chart moves along with the text.
    let near = '';
    function follow(now) {
      const c = st.at.k === 'chapter' && st.at.id; if (!c || narrow()) return;
      const line = page.getBoundingClientRect().top + page.clientHeight * (.4 + .6 * Math.min(1, page.scrollTop / Math.max(1, page.scrollHeight - page.clientHeight))); let hit = null;
      for (const a of page.querySelectorAll('p .tw-e')) if (a.getBoundingClientRect().top < line) hit = a; else break;
      const id = hit ? hit.dataset.go.slice(6) : C[c].ev[0]; if (id === near && !now) return; near = id;
      const x = X[id], y = TOP + row(E[id].lanes[0]) * RH, off = y < scroll.scrollTop || y + RH > scroll.scrollTop + scroll.clientHeight; if (x !== undefined && (now || off || x < scroll.scrollLeft + LEFT + 20 || x + CW > scroll.scrollLeft + scroll.clientWidth - 20)) scroll.scrollTo({ left: x - LEFT - (scroll.clientWidth - LEFT) * .3, top: off ? y - scroll.clientHeight / 2 : scroll.scrollTop, behavior: calm || now ? 'auto' : 'smooth' });
    }
    let wait = 0; page.addEventListener('scroll', () => { clearTimeout(wait); wait = setTimeout(() => { keep(); follow(); }, 140); }, { passive: true });

    /* ---- the directory ---- */
    function drawDir() {
      const t = plain(st.term), rows = D.entries.filter(e => (!st.type || e.type === st.type) && (!st.land || e.land === st.land) && (!t || e.key.includes(t)));
      if (!dir.firstChild) dir.innerHTML = `<div class="tw-filter"><select aria-label="Kind of page"><option value="">Everything</option>${Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select><select aria-label="Nation"><option value="">All of Teyvat</option>${ORDER.map(l => `<option value="${l}">${l === 'world' ? 'No single nation' : LANES[l][0]}</option>`).join('')}</select><input type="search" aria-label="Filter the list" placeholder="Filter by name" autocomplete="off"></div><div class="tw-count" role="status"></div><div class="tw-list"></div>`;
      dir.querySelector('.tw-count').textContent = rows.length + (rows.length === 1 ? ' page' : ' pages');
      const by = ORDER.map(l => [l, rows.filter(e => e.land === l)]).filter(r => r[1].length);
      dir.querySelector('.tw-list').innerHTML = by.map(([l, r]) => `<h3 aria-level="2" style="--tone:${LANES[l][1]}">${l === 'world' ? 'The whole world' : LANES[l][0]}</h3>${r.map(e => `<button type="button" data-go="entry:${e.id}">${face(e)}<span>${esc(e.name)}<em>${TYPES[e.type][1]}</em></span></button>`).join('')}`).join('') || '<p>Nothing by that name.</p>';
      markDir();
    }
    const markDir = () => { for (const b of dir.querySelectorAll('.tw-list button')) { const on = st.at.k === 'entry' && b.dataset.go === 'entry:' + st.at.id; if (on) { b.setAttribute('aria-current', 'true'); const l = b.closest('.tw-list'), y = b.offsetTop; if (y < l.scrollTop + 40 || y > l.scrollTop + l.clientHeight - 60) l.scrollTop = y - l.clientHeight / 3; } else b.removeAttribute('aria-current'); } };

    /* ---- moving around ---- */
    const titleOf = a => a.k === 'chapter' ? a.id ? `chapter ${C[a.id].n + 1}` : 'the chapters' : a.k === 'entry' ? EN[a.id].name : a.k === 'event' ? E[a.id].title : a.k === 'quest' ? D.told[a.id] || 'the quest' : a.k === 'none' ? 'the timeline' : 'the wiki';
    const hash = a => a.k === 'chapter' ? '#story' + (a.id ? '-' + a.id : '') : a.k === 'entry' ? '#wiki-' + a.id : a.k === 'event' ? '#event-' + a.id : a.k === 'quest' ? '#quest-' + a.id : a.k === 'none' ? '#timeline' : '#wiki';
    let asked = 0;
    async function go(k, id = '', o = {}) {
      const turn = ++asked;
      if (k === 'quest') { try { await quests(); } catch (e) { console.error(e); } if (turn !== asked) return; if (Q ? !Q[id] : !D.told[id]) { if (!page.firstChild) go('chapter', '', { fresh: 1, quiet: 1 }); return; } }
      if (!o.back && !o.fresh && st.at.k) { st.trail.push({ ...st.at, view: st.view, top: page.scrollTop, q: o.q }); if (st.trail.length > 60) st.trail.shift(); }
      if (o.fresh) st.trail = [];
      st.at = { k, id }; if (o.view) st.view = o.view; else if (k === 'chapter') st.view = 'story'; else if (k === 'home') st.view = 'wiki';
      paint(o);
      if (!o.quiet) history.replaceState(null, '', hash(st.at));
    }
    function paint(o = {}) {
      const had = box.contains(document.activeElement), a = st.at, open = a.k !== 'none', p = open ? P[a.k](a.id) : null, prev = st.trail[st.trail.length - 1];
      box.dataset.view = st.view; box.classList.toggle('reading', open); box.classList.toggle('home', a.k === 'home');
      box.querySelectorAll('.tw-tabs [data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === st.view));
      dir.hidden = st.view !== 'wiki'; $('.tw-time').hidden = st.view === 'wiki'; read.hidden = !open; if (st.view !== 'wiki') drawChart();
      if (open) {
        const i = a.k === 'chapter' && a.id ? C[a.id].n : -1, seq = a.k === 'event' ? st.view !== 'wiki' && shown.length ? shown : EV : null, j = seq ? seq.findIndex(e => e.id === a.id) : -1;
        const l = i >= 0 ? CH[i - 1] ? 'chapter:' + CH[i - 1].id : 'chapter:' : j > 0 ? 'event:' + seq[j - 1].id : '', r = i >= 0 ? CH[i + 1] && 'chapter:' + CH[i + 1].id : a.k === 'chapter' ? 'chapter:' + CH[0].id : j >= 0 && seq[j + 1] ? 'event:' + seq[j + 1].id : '';
        const what = a.k === 'event' ? ' event' : ' chapter';
        nav.innerHTML = `${prev && a.k !== 'chapter' ? `<button type="button" class="tw-back" data-act="back">${I.back}<span>Back to ${esc(titleOf(prev))}</span></button>` : `<span>${esc(p.name)}</span>`}
          ${a.k === 'event' || a.k === 'chapter' ? `<button type="button" class="tw-sq" data-step="${l}" aria-label="Previous${what}"${l ? '' : ' disabled'}>${I.back}</button><button type="button" class="tw-sq" data-step="${r || ''}" aria-label="Next${what}"${r ? '' : ' disabled'}>${I.next}</button>` : ''}
          ${st.view === 'time' ? `<button type="button" class="tw-sq" data-act="shut" aria-label="Close">${I.close}</button>` : st.view === 'wiki' && a.k !== 'home' ? `<button type="button" class="tw-sq tw-all" data-act="home" aria-label="All pages">${I.close}</button>` : ''}`;
        page.innerHTML = `<div class="tw-text">${p.html}</div>`; page.scrollTop = o.top || 0; page.setAttribute('aria-label', page.querySelector('h2').textContent);
      }
      if (st.view === 'wiki') { if (!dir.firstChild) drawDir(); markDir(); }
      else { const c = chapter(); requestAnimationFrame(() => { markMini(); if (a.k === 'event') reveal([a.id], o.fresh); else if (c && !o.top) reveal(c.ev, o.fresh); else if (c) follow(1); }); keep(); }
      tip.hidden = true;
      const f = document.activeElement; if (o.focus || (had && (!box.contains(f) || !f.offsetParent))) [page, scroll, $('.tw-tabs [aria-pressed=true]')].find(n => n.offsetParent).focus({ preventScroll: true });
      if (!o.quiet && narrow()) { const y = box.getBoundingClientRect().top; if (y < 0 || y > innerHeight * .5) fig.scrollIntoView(); }
    }
    const resume = () => go('chapter', kept.id, { fresh: 1, top: kept.top, focus: 1 });
    function back() { const p = st.trail.pop(); if (p) go(p.k, p.id, { back: 1, view: p.view, top: p.top, focus: 1 }); const a = p && p.q && page.querySelector(`a[data-go="${p.q}"]`); if (a) { a.classList.add('was'); a.focus({ preventScroll: true }); tip.hidden = true; } }
    function view(v) { if (v === 'story') st.view === 'story' && st.at.k === 'chapter' ? go('chapter', '', { fresh: 1 }) : resume(); else if (v === 'wiki') go('home', '', { fresh: 1, view: v }); else { st.trail = []; st.at = { k: 'none' }; st.view = 'time'; paint(); if (!narrow()) reveal([shown[0].id], 1); history.replaceState(null, '', '#timeline'); } }
    function lane(l) { st.lane = l; if (st.view !== 'time') { st.view = 'time'; st.trail = []; st.at = { k: 'none' }; paint(); history.replaceState(null, '', '#timeline'); } else drawChart(); if (shown[0]) narrow() ? scroll.scrollTop = 0 : reveal([shown[0].id], 1); }
    $('.tw-pick').addEventListener('change', ev => lane(ev.target.value));
    const big = () => { const on = box.classList.toggle('full'); document.documentElement.classList.toggle('ty-lock', on); const b = $('[data-act=big]'); b.innerHTML = on ? I.close : I.big; b.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen'); if (!on) fig.scrollIntoView(); };

    box.addEventListener('click', ev => {
      if (ev.target.closest('a[href^="#teyvat-"]')) { if (box.classList.contains('full')) big(); history.replaceState(null, '', hash(st.at)); return; }
      const b = ev.target.closest('[data-go],[data-view],[data-act],[data-lvl],[data-step],[data-x],[data-lane]'); if (!b || b === box || (b.matches('a') && (ev.metaKey || ev.ctrlKey || ev.shiftKey))) return;
      const d = b.dataset, key = ev.detail === 0; 
      if (b.tagName === 'A') ev.preventDefault();
      if (d.go !== undefined) { const [k, id] = d.go.split(':'); shut(); if (b.closest('.tw-hits')) { input.value = ''; go(k, id, { fresh: 1, view: k === 'entry' || k === 'quest' ? 'wiki' : k === 'event' ? 'time' : 'story', focus: 1 }); } else if (k === 'chapter') { go(k, id, { fresh: 1, focus: key || !!b.closest('.tw-page') }); } else if (b.closest('.tw-dir')) go(k, id, { fresh: 1, focus: key || narrow() }); else go(k, id, { focus: key || !!b.closest('.tw-page'), q: b.tagName === 'A' && d.go }); }
      else if (d.step) { const [k, id] = d.step.split(':'); const at = [...nav.querySelectorAll('[data-step]')].indexOf(b); go(k, id, { back: 1 }); const again = nav.querySelectorAll('[data-step]')[at]; (again && !again.disabled ? again : page).focus({ preventScroll: true }); }
      else if (d.view) view(d.view);
      else if (d.lane) { const side = b.closest('.tw-names'); lane(st.lane === d.lane ? '' : d.lane); if (side && !b.isConnected) chart.querySelector(`.tw-names [data-lane="${d.lane}"]`).focus({ preventScroll: true }); }
      else if (d.lvl) { st.lane = ''; const mid = shown.find(e => X[e.id] >= scroll.scrollLeft + LEFT); st.lvl = +d.lvl; drawChart(); if (mid && !narrow()) { const m = shown.find(e => e.n >= mid.n); if (m) scroll.scrollLeft = X[m.id] - LEFT - 20; } }
      else if (d.x) scroll.scrollTo({ left: d.x - LEFT, behavior: calm ? 'auto' : 'smooth' });
      else if (d.act === 'back') back(); else if (d.act === 'big') big(); else if (d.act === 'resume') resume(); else if (d.act === 'home') go('home', '', { fresh: 1 });
      else if (d.act === 'shut') { const was = st.at; st.trail = []; st.at = { k: 'none' }; paint(); const c = was.k === 'event' && chart.querySelector(`[data-go="event:${was.id}"]`); (c || scroll).focus({ preventScroll: true }); const y = c ? c.offsetTop - scroll.scrollTop : -1; if (was.k === 'event' && narrow() && (y < 0 || y > scroll.clientHeight - 40)) reveal([(shown.find(e => e.n >= E[was.id].n) || shown[shown.length - 1]).id]); history.replaceState(null, '', '#timeline'); }
    });
    box.addEventListener('keydown', ev => {
      if (ev.key !== 'Escape') return;
      if (!hits.hidden) { shut(); input.focus(); } else if (st.trail.length) back(); else if (st.view === 'time' && st.at.k !== 'none') nav.querySelector('[data-act=shut]').click(); else if (box.classList.contains('full')) big(); else return;
      ev.preventDefault();
    });

    // Drag the chart with the mouse. Touch and trackpads scroll it by themselves.
    let grab = null;
    scroll.addEventListener('pointerdown', ev => { if (ev.pointerType === 'mouse' && ev.button === 0 && !narrow()) grab = { x: ev.clientX, y: ev.clientY, l: scroll.scrollLeft, t: scroll.scrollTop, on: 0 }; });
    addEventListener('pointermove', ev => { if (!grab) return; const dx = ev.clientX - grab.x; if (!grab.on && Math.abs(dx) < 5) return; grab.on = 1; scroll.classList.add('drag'); scroll.scrollLeft = grab.l - dx; scroll.scrollTop = grab.t - (ev.clientY - grab.y); });
    addEventListener('pointerup', () => { if (grab && grab.on) { const stop = e => { e.stopPropagation(); e.preventDefault(); }; scroll.addEventListener('click', stop, true); setTimeout(() => { scroll.removeEventListener('click', stop, true); scroll.classList.remove('drag'); }); } grab = null; });
    scroll.addEventListener('scroll', markMini, { passive: true });
    chart.addEventListener('pointerover', ev => { const b = ev.target.closest('.tw-ev'); if (ev.pointerType === 'mouse' && st.at.k !== 'event') arrows(null, b && b.dataset.go.slice(6)); });
    chart.addEventListener('pointerleave', () => arrows(st.at.k === 'event' ? st.at.id : null));

    // One sentence about a linked name, shown under the pointer or on focus.
    const peek = a => {
      if (!a) { tip.hidden = true; return; }
      const [k, id] = a.dataset.go.split(':'), r = a.getClientRects()[0], q = box.getBoundingClientRect();
      tip.innerHTML = k === 'entry' ? `${face(EN[id])}<span><b>${esc(EN[id].name)}</b>${rich(EN[id].one).replace(/<[^>]+>/g, '')}</span>` : `<span><b>${esc(E[id].title)}</b>${esc(E[id].when)}</span>`;
      tip.hidden = false; const w = tip.offsetWidth, h = tip.offsetHeight;
      tip.style.left = Math.max(8, Math.min(q.width - w - 8, r.left - q.left)) + 'px'; tip.style.top = (r.bottom - q.top + h + 12 > q.height ? r.top - q.top - h - 8 : r.bottom - q.top + 8) + 'px';
    };
    page.addEventListener('pointerover', ev => { if (ev.pointerType === 'mouse') peek(ev.target.closest('a[data-go]')); });
    page.addEventListener('pointerleave', () => peek()); page.addEventListener('scroll', () => peek(), { passive: true });
    page.addEventListener('focusin', ev => { if (ev.target.matches('a[data-go]:focus-visible')) peek(ev.target); }); page.addEventListener('focusout', () => peek());

    /* ---- search ---- */
    const pool = [...D.entries.map(e => ({ k: 'entry', id: e.id, t: e.name, s: e.key, m: TYPES[e.type][1] + ' · ' + LANES[e.land][0], w: 3 })), ...EV.map(e => ({ k: 'event', id: e.id, t: e.title, s: plain(e.title), m: 'Event · ' + e.when, w: e.imp / 2 })), ...Object.entries(D.told).map(([id, t]) => ({ k: 'quest', id, t, s: plain(t), m: 'Quest', w: .4 }))];
    let act = -1;
    const shut = () => { hits.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); act = -1; };
    function search() {
      const q = plain(input.value.trim()); if (!q) return shut();
      const words = q.split(/\s+/);
      const r = pool.map(p => [p, words.every(w => p.s.includes(w)) ? p.w + (p.s === q ? 9 : p.s.startsWith(q) ? 5 : (' ' + p.s).includes(' ' + q) ? 3 : 0) : 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1] || a[0].t.length - b[0].t.length).slice(0, 14);
      hits.innerHTML = r.map(([p], i) => `<button type="button" role="option" id="tw-h${i}" tabindex="-1" data-go="${p.k}:${p.id}" aria-selected="false">${esc(p.t)}<em>${esc(p.m)}</em></button>`).join('') || '<p>Nothing by that name. Try a shorter word.</p>';
      hits.hidden = false; act = -1; input.setAttribute('aria-expanded', 'true');
    }
    input.addEventListener('input', search); input.addEventListener('focus', search);
    input.addEventListener('keydown', ev => {
      const o = [...hits.querySelectorAll('button')]; if (hits.hidden || !o.length) return;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); act = (act + (ev.key === 'ArrowDown' ? 1 : -1) + o.length) % o.length; o.forEach((b, i) => b.setAttribute('aria-selected', i === act)); o[act].scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', o[act].id); }
      else if (ev.key === 'Enter') { ev.preventDefault(); o[Math.max(0, act)].click(); }
    });
    document.addEventListener('pointerdown', ev => { if (!ev.target.closest('.tw-find')) shut(); });
    $('.tw-find').addEventListener('focusout', ev => { if (ev.relatedTarget && !ev.relatedTarget.closest('.tw-find')) shut(); });
    dir.addEventListener('input', ev => { const [a, b] = dir.querySelectorAll('select'); st.type = a.value; st.land = b.value; st.term = dir.querySelector('input').value; drawDir(); dir.querySelector('.tw-list').scrollTop = 0; });

    /* ---- links from the article and the address ---- */
    let first = true;                                                         // reloading a chapter keeps the place
    function open(h, quiet) {
      const m = h.match(/^#(story|event|wiki|quest|timeline)(?:-([\w-]+))?$/); if (!m) return false;
      const [, k, id] = m;
      if (k === 'timeline') view('time'); else if (k === 'story' && (!id || C[id])) go('chapter', id || '', { fresh: 1, view: 'story', top: first && id === kept.id ? kept.top : 0 });
      else if (k === 'wiki' && !id) view('wiki'); else if (k === 'wiki' && EN[id]) go('entry', id, { fresh: 1, view: 'wiki' }); else if (k === 'event' && E[id]) go('event', id, { fresh: 1, view: 'time' }); else if (k === 'quest' && id) go('quest', id, { fresh: 1, view: 'wiki' }); else return false;
      if (!quiet) fig.scrollIntoView(); return true;
    }
    document.addEventListener('click', ev => { const a = ev.target.closest('a[href^="#"]'); if (a && !ev.defaultPrevented && !box.contains(a) && open(a.getAttribute('href'))) { ev.preventDefault(); page.focus({ preventScroll: true }); } });
    addEventListener('hashchange', () => open(location.hash));
    let was = null; new ResizeObserver(() => { const n = narrow(), turned = was !== null && n !== was; if (n !== was) { was = n; chart.dataset.key = ''; } if (st.view !== 'wiki') { drawChart(); if (turned && !n) st.at.k === 'event' ? reveal([st.at.id], 1) : follow(1); } markMini(); }).observe(box);
    if (!open(location.hash)) go('chapter', '', { fresh: 1, quiet: 1 }); first = false;
    fig.classList.add('ready'); fig.wiki = { open, go, D };
  }
})();
