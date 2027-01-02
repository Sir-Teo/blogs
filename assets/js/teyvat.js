/* =========================================================================
   The Genshin Impact post: five figures over two data sets.

   #gi-time     699 events, one line for each nation. Pick a question and press
                "Why?" to walk back from cause to cause. Fits the page: time runs
                right on a wide screen and down on a phone.
   #gi-story    the whole story in fifteen chapters.
   #gi-wiki     525 pages, one at a time.
   #gi-quests   492 quest recaps, a dot for each, and the threads through them.
   #gnoses      seven lines that end up in one place.

   teyvat-wiki.json holds names, dates and links. Its texts, and the quest
   recaps in teyvat.json, are fetched when a reader first needs them.
   Addresses that open a place: #story-c9, #event-<id>, #wiki-<id>, #quest-<id>.
   ========================================================================= */
(() => {
  'use strict';
  const K = window.StoryKit, { T, t, esc, zh } = K, $ = id => document.getElementById(id), root = $('gi-time');
  if (!root) return;
  const comma = zh ? '，' : ', ', stop = zh ? '：' : ': ', url = root.dataset;
  let act = () => {};
  const go = K.links('a[data-gi]', a => act(a.dataset.gi));
  K.load(url.src).then(D => window.inTurn ? window.inTurn(() => start(D)) : start(D)).catch(e => { console.error(e); ['gi-time', 'gi-story', 'gi-wiki', 'gi-quests', 'gnoses'].forEach(i => { const f = $(i); if (f) { f.querySelectorAll('.sk-wait').forEach(n => n.remove()); window.figureFailed(f); } }); });

  const LANE = { world: ['The whole world', '#8b8378'], khaenriah: ['Khaenri’ah', '#6a4a36'], mondstadt: ['Mondstadt', '#169a84'], liyue: ['Liyue', '#c48a0d'], inazuma: ['Inazuma', '#8a50cf'], sumeru: ['Sumeru', '#5a9a22'], fontaine: ['Fontaine', '#2a62c9'], natlan: ['Natlan', '#dd5027'], nodkrai: ['Nod-Krai', '#c4519d'], snezhnaya: ['Snezhnaya', '#3fa3cc'] };
  const ORDER = Object.keys(LANE), REGION = ['mondstadt', 'liyue', 'inazuma', 'sumeru', 'fontaine', 'natlan', 'nodkrai', 'snezhnaya'];
  const TYPE = { person: ['People', 'Person'], god: ['Gods and dragons', 'God or great power'], group: ['Groups', 'Group'], place: ['Places', 'Place'], idea: ['Ideas and events', 'Idea'], people: ['Kinds of beings', 'Kind of being'], thing: ['Things', 'Thing'] };
  const KIND = { Journey: 'Main story', Character: 'Character story', Hangout: 'Hangout story', World: 'World story', Tribe: 'Tribe story', Commission: 'Commission story', Event: 'Limited event', History: 'History' };
  // Five questions a new player asks, and the causes behind each, latest first. Every step is a link in the data.
  const ASK = [
    ['Why does a dragon attack Mondstadt?', 't08-stormterror-attack t07-stormterror t05-durin t05-gold-monsters t05-sinners t05-vessel t04-sibling-crowned t04-sibling-summoned t04-ship-crash', 'Eight steps back from the first dragon fight, and it is your own ship that falls out of the sky.'],
    ['Why won’t your twin come home?', 't08-sibling-abyss t06-twin-joins t06-order t05-khaenriah-falls t05-gods-summoned t04-irmin-abyss t01-nibelung-returns t01-moons-raised t01-saint-warning', 'The quarrel your twin has joined is older than people.'],
    ['Why is Inazuma closed?', 't07-decree t06-euthymia t05-makoto-dies t05-gods-summoned t04-secrets-beyond-sky t04-irmin-king', 'It goes back to the last king of a country that no longer exists.'],
    ['Why does Fontaine flood?', 't09-flood t01-original-sin t01-egeria t01-sovereigns-fall t01-four-shades t01-arrival', 'Fontaine’s flood starts with the day heaven arrived.'],
    ['Why do the Fatui want the Gnoses?', 't07-lazzo t06-fatui t05-anastasya t05-belyi-tsar t02-tsar-archon', 'A ruler of the north wanted to bring down heaven long before there were any Fatui.']
  ].map(q => [q[0], q[1].split(' '), q[2]]);

  function start(D) {
    const EV = D.events, E = {}, EN = Object.fromEntries(D.entries.map(e => [e.id, e])), CH = D.chapters;
    EV.forEach((e, i) => { E[e.id] = e; e.n = i; e.from = []; e.c = LANE[e.lanes[0]][1]; }); EV.forEach(e => e.to.forEach(i => E[i].from.push(e.id)));
    D.entries.forEach(e => { e.ev = []; }); EV.forEach(e => e.who.forEach(w => EN[w].ev.push(e.id)));
    let words; const W = () => words || (words = K.load(url.words).catch(e => { words = null; throw e; }));
    let atlas; const A = () => atlas || (atlas = K.load(url.stories).then(a => { a.by = {}; a.stories.forEach((s, i) => { s.n = i; s.id = s.ids[0]; s.ids.forEach(q => { a.by[q] = s; }); }); return a; }).catch(e => { atlas = null; throw e; }));
    let index; const Q = () => index || (index = K.load(url.quests).catch(e => { index = null; throw e; }));
    const land = l => T(LANE[l][0]), lands = e => e.lanes.map(land).join(comma), sorry = `<p class="q-say">${t('This could not load. Check your connection and try again.')}</p>`;
    // [[entry|words]] is a name with a page. [event:id|words] is an event, numbered as the chapter numbers it.
    const rich = (s, at, num) => esc(s).replace(/\[\[([\w-]+)(?:\|([^\]]+))?\]\]/g, (_, i, w) => i === at || !EN[i] ? w || (EN[i] ? esc(EN[i].name) : i) : K.word(`class="gi-name" data-wiki="${i}"`, w || esc(EN[i].name))).replace(/\[event:([\w-]+)\|([^\]]+)\]/g, (_, i, w) => K.word(`data-ev="${i}" aria-expanded="false"`, w + (num ? `<sup>${num.indexOf(i) + 1}</sup>` : '')));
    const paras = (s, at) => s.split('~~').map(p => `<p>${rich(p, at)}</p>`).join('');
    const names = l => `<div class="sk-chips gi-who">${l.map(i => `<button type="button" data-wiki="${i}">${esc(EN[i].name)}</button>`).join('')}</div>`;
    const to = (i, attr = 'event') => `<button type="button" class="sk-to" data-${attr}="${i}">${esc(E[i].title)}<em>${esc(E[i].when)}</em></button>`;
    const many = (l, n, f) => l.slice(0, n).map(f).join('') + (l.length > n ? `<details class="gi-more"><summary>${t(`# more`.replace('#', l.length - n))}</summary>${l.slice(n).map(f).join('')}</details>` : '');
    const src = l => `<details class="gi-more gi-src"><summary>${t('Sources')}</summary><p><span>${t('Written in my own words from the Genshin Impact Wiki')}</span>${stop}${l.map(p => p.split('|')).map(([p, at = p]) => `<a href="https://genshin-impact.fandom.com/wiki/${at.replace(/ /g, '_').split('/').map(encodeURIComponent).join('/')}" target="_blank" rel="noopener">${esc(p)}</a>`).join(comma)}${zh ? '。' : '.'}</p></details>`;
    const sure = e => e.sure === 'inferred' ? `<p class="q-label">${t('The game hints at this and never says it outright.')}</p>` : e.sure === 'disputed' ? `<p class="q-label">${t('Accounts of this inside the game disagree.')}</p>` : '';

    /* ------------------------------------------------ every event, and why */
    const time = (() => {
      const box = K.mount(root, `
        <div class="sk-chips gi-ask" role="group" aria-label="${t('Pick a question')}">${ASK.map((q, i) => `<button type="button" data-ask="${i}" aria-pressed="false">${t(q[0])}</button>`).join('')}</div>
        <div class="sk-pic gi-map"></div>
        <div class="gi-now"></div>
        <div class="gi-tools"><div class="sk-find"></div><label><span class="q-sr">${t('Follow one nation')}</span><select class="q-pick"><option value="">${t('All nations')}</option>${ORDER.map(l => `<option value="${l}">${t(LANE[l][0])}</option>`).join('')}</select></label>${K.stepper('event', '')}</div>`);
      const q = s => box.querySelector(s), pic = q('.gi-map'), now = q('.gi-now'), count = q('.sk-count'), pick = q('select');
      let M = null, trail = [], ask = -1, hover = null, lane = '', turn = 0;
      const cur = () => trail[trail.length - 1];
      function layout(w) {
        const wide = w > 700, pad = wide ? 96 : 12, LS = wide ? 33 : (w - 108) / 9, off = wide ? 20 : 64, U = wide ? w - pad - 14 : Math.round(w * 1.75), top = wide ? 0 : 74;
        const per = D.eras.map((_, i) => EV.filter(e => e.era === i)), min = D.eras.map(e => wide ? K.textWidth(T(e.short), 12) + 12 : 26), free = U - min.reduce((a, b) => a + b); let a = wide ? pad : top; const era = [], at = {};
        per.forEach((l, i) => { const size = min[i] + free * l.length / EV.length; era.push([a, size]); l.forEach((e, k) => { at[e.id] = a + 5 + (k + .5) / l.length * (size - 8); }); a += size; });
        const L = Object.fromEntries(ORDER.map((l, i) => [l, off + i * LS])), H = wide ? off + LS * 9 + 42 : top + U + 6;
        return { w, wide, era, H, L, LS, xy: (id, l) => wide ? [at[id], L[l || E[id].lanes[0]]] : [L[l || E[id].lanes[0]], at[id]] };
      }
      const curve = (a, b) => { const p = M.xy(a), q = M.xy(b); if (M.wide) { const m = (q[0] - p[0]) * .5, h = p[1] === q[1] ? Math.min(30, 6 + Math.abs(q[0] - p[0]) * .12) : 0; return `M${p.map(n => n.toFixed(1))}C${(p[0] + m).toFixed(1)} ${(p[1] - h).toFixed(1)} ${(q[0] - m).toFixed(1)} ${(q[1] - h).toFixed(1)} ${q.map(n => n.toFixed(1))}`; } const m = (q[1] - p[1]) * .5, h = p[0] === q[0] ? Math.min(24, 6 + Math.abs(q[1] - p[1]) * .12) * (p[0] > M.w - 40 ? -1 : 1) : 0; return `M${p.map(n => n.toFixed(1))}C${(p[0] + h).toFixed(1)} ${(p[1] + m).toFixed(1)} ${(q[0] + h).toFixed(1)} ${(q[1] - m).toFixed(1)} ${q.map(n => n.toFixed(1))}`; };
      function draw(w) {
        const m = M = layout(w || M.w), R = m.wide ? [0, 2.1, 2.9, 4.8] : [0, 1.5, 2.1, 3.7], end = m.era[13][0] + m.era[13][1]; let back = '', lines = '', dots = '';
        m.era.forEach(([a, s], i) => { const n = t(D.eras[i].short); back += m.wide ? `${i ? `<path d="M${a.toFixed(1)} 8V${m.H - 30}" stroke="#efedea"/>` : ''}<text x="${(a + s / 2).toFixed(1)}" y="${m.H - 12}" text-anchor="middle">${n}</text>` : `<path d="M0 ${a.toFixed(1)}H${m.w}" stroke="#e9e6e2"/>`; });
        ORDER.forEach(l => { const v = m.L[l]; lines += m.wide ? `<path d="M${m.era[0][0]} ${v.toFixed(1)}H${end.toFixed(1)}" stroke="${LANE[l][1]}" stroke-opacity=".34" stroke-width="1.5"/><text class="nm" x="${m.era[0][0] - 10}" y="${(v + 4).toFixed(1)}" text-anchor="end" fill="${LANE[l][1]}">${l === 'world' ? t('Everywhere') : t(LANE[l][0])}</text>` : `<path d="M${v.toFixed(1)} ${m.era[0][0]}V${end.toFixed(1)}" stroke="${LANE[l][1]}" stroke-opacity=".34" stroke-width="1.5"/><text class="nm" transform="translate(${(v + 3).toFixed(1)} ${m.era[0][0] - 7}) rotate(-52)" fill="${LANE[l][1]}">${l === 'world' ? t('Everywhere') : t(LANE[l][0])}</text>`; });
        const web = [[], [], [], []]; let k = 0; EV.forEach(e => e.to.forEach(i => web[k++ % 4].push(curve(e.id, i))));
        EV.forEach(e => { const p = m.xy(e.id); dots += `<circle data-k="${e.id}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${R[e.imp]}" fill="${e.c}"/>`; });
        const tags = m.wide ? '' : m.era.map(([a], i) => `<text class="era" x="0" y="${(a + 11).toFixed(1)}">${t(D.eras[i].short.split(/, |、|，/)[0])}</text>`).join('');
        pic.innerHTML = `<svg viewBox="0 0 ${m.w} ${Math.ceil(m.H)}" height="${Math.ceil(m.H)}" role="img" aria-label="${t('699 events in order, on one line for each nation. The buttons below step through them.')}"><g class="ticks">${back}</g><g class="web">${web.map(p => `<path d="${p.join('')}" fill="none" stroke="#3a3a55" stroke-opacity="${m.wide ? .05 : .036}"/>`).join('')}</g>${lines}${tags}<g class="dots">${dots}</g><g class="on"></g></svg>`; paint();
      }
      function paint() {
        if (!M) return; const g = pic.querySelector('.on'), id = cur(), e = E[id], r = M.wide ? 7.5 : 6.5; let h = '';
        pic.querySelector('.dots').classList.toggle('dim', !!id || !!lane); pic.querySelectorAll('.dots .hot').forEach(n => n.classList.remove('hot')); if (lane) EV.forEach(v => { if (v.lanes.includes(lane)) { const n = pic.querySelector(`.dots [data-k="${v.id}"]`); n.classList.add('hot'); } });
        if (id) {
          const thin = (a, b, c) => `<path d="${curve(a, b)}" fill="none" stroke="${c}" stroke-width="1.6"/>`; e.from.forEach(i => { if (i !== trail[trail.length - 2]) h += thin(i, id, E[i].c); }); e.to.forEach(i => { if (i !== trail[trail.length - 2]) h += thin(id, i, e.c); });
          [...e.from, ...e.to].forEach(i => { const p = M.xy(i); h += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${M.wide ? 4.5 : 3.6}" fill="${E[i].c}"/>`; });
          for (let i = 1; i < trail.length; i++) { const [a, b] = E[trail[i]].n < E[trail[i - 1]].n ? [trail[i], trail[i - 1]] : [trail[i - 1], trail[i]]; h += `<path d="${curve(a, b)}" fill="none" stroke="#fff" stroke-width="${M.wide ? 7 : 6}"/><path d="${curve(a, b)}" fill="none" stroke="#282828" stroke-width="${M.wide ? 3 : 2.6}"${i === trail.length - 1 ? ' class="fresh" pathLength="1"' : ''}/>`; }
          trail.slice(0, -1).forEach(i => { const p = M.xy(i); h += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r - 1.5}" fill="${E[i].c}" stroke="#282828" stroke-width="2"/>`; });
          const p = M.xy(id); h += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r + 1}" fill="${e.c}" stroke="#282828" stroke-width="3"/>`;
        }
        const k = hover && hover !== id ? hover : id; if (k) { const p = M.xy(k), s = E[k].title, max = M.w - 8; let n = s, tw = K.textWidth(n, 13, 500) + 16; while (tw > max) { n = n.slice(0, -6) + '…'; tw = K.textWidth(n, 13, 500) + 16; } const x = Math.max(2, Math.min(M.w - tw - 2, p[0] - tw / 2)), y = p[1] - 40 < 0 ? p[1] + 15 : p[1] - 39; h += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${tw.toFixed(1)}" height="25" rx="4" fill="#282828"/><text class="tag" x="${(x + tw / 2).toFixed(1)}" y="${(y + 17).toFixed(1)}" text-anchor="middle">${esc(n)}</text>`; }
        g.innerHTML = h;
      }
      const best = id => { const c = ask >= 0 ? ASK[ask][1] : [], i = c.indexOf(id); if (i >= 0 && c[i + 1]) return c[i + 1]; if (i >= 0) return null; return E[id].from.slice().sort((a, b) => E[b].imp - E[a].imp || E[b].n - E[a].n)[0]; };
      async function card() {
        const id = cur(), e = E[id], mine = ++turn, prev = trail[trail.length - 2], why = best(id), steps = ask >= 0 ? trail.length - 1 : 0, last = ask >= 0 && id === ASK[ask][1][ASK[ask][1].length - 1];
        count.textContent = T(`${e.n + 1} of ${EV.length}`); box.querySelectorAll('[data-ask]').forEach((b, i) => b.setAttribute('aria-pressed', i === ask)); now.style.setProperty('--c', e.c);
        now.innerHTML = `<div class="gi-say">${prev ? `<button type="button" class="sk-back" data-back>${K.arrow(-1)}<span>${esc(E[prev].title)}</span></button>` : ''}<p class="q-label">${esc(e.when)}</p><h3 tabindex="-1" aria-level="2">${esc(e.title)}</h3><div class="gi-text"><p class="q-label">${t('Loading…')}</p></div>${last ? `<p class="gi-end">${t(ASK[ask][2])}</p>` : ''}${why ? `<button type="button" class="q-go gi-why" data-why="${why}">${t(steps ? 'And why did that happen?' : 'Why did that happen?')}</button>` : e.from.length ? '' : last ? '' : `<p class="gi-end">${t('No earlier cause is known. This is where it starts.')}</p>`}</div>
          <div class="gi-links"><div>${e.from.length ? `<h4>${t('Because of')}</h4>${many(e.from.slice().sort((a, b) => E[b].imp - E[a].imp), M.wide ? 4 : 3, i => to(i, 'step'))}` : ''}</div><div>${e.to.length ? `<h4>${t('Which led to')}</h4>${many(e.to.slice().sort((a, b) => E[b].imp - E[a].imp), M.wide ? 4 : 3, i => to(i, 'step'))}` : ''}</div></div>`;
        try { const w = (await W()).events[id]; if (mine !== turn) return; now.querySelector('.gi-text').innerHTML = paras(w.text) + sure(e);
          const c = CH.findIndex(c => c.ev.includes(id)); now.insertAdjacentHTML('beforeend', `<div class="gi-rest"><p class="q-label">${esc(lands(e))}</p>${e.who.length ? names(e.who.slice(0, 8)) : ''}${c >= 0 ? `<button type="button" class="sk-go" data-chapter="${CH[c].id}">${t('Chapter ' + (c + 1))}${stop}${esc(CH[c].title)}</button>` : ''}${w.told.slice(0, 3).map(i => `<button type="button" class="sk-go" data-quest="${i}">${t('Quest')}${stop}${esc(D.told[i] || i)}</button>`).join('')}${src(w.src)}</div>`); } catch (x) { if (mine === turn) now.querySelector('.gi-text').innerHTML = sorry; }
      }
      function set(l, a = -1) { trail = l; ask = a; hover = null; paint(); card(); }
      const pickEvent = (id, scroll) => { set([id]); if (scroll) K.show(pic, 80); };
      const step = id => { trail.push(id); if (trail.length > 40) trail.shift(); paint(); card(); const h = now.querySelector('h3'), r = now.getBoundingClientRect(); if (r.top > innerHeight - 160 || r.top < 0) K.show(M.wide ? pic : now, 80); h.focus({ preventScroll: true }); };
      const nearest = ev => { const r = pic.getBoundingClientRect(), x = (ev.clientX - r.left) * M.w / r.width, y = (ev.clientY - r.top) * M.w / r.width; let b = [M.wide ? 18 : 22, null]; for (const e of EV) { if (lane && !e.lanes.includes(lane)) continue; const p = M.xy(e.id), d = Math.hypot(p[0] - x, p[1] - y) - e.imp * 1.5; if (d < b[0]) b = [d, e.id]; } return b[1]; };
      pic.addEventListener('click', ev => { const k = nearest(ev); if (k) set([k]); });
      pic.addEventListener('pointermove', ev => { if (ev.pointerType === 'touch') return; const k = nearest(ev); if (k !== hover) { hover = k; pic.style.cursor = k ? 'pointer' : ''; paint(); } }); pic.addEventListener('pointerleave', () => { if (hover) { hover = null; paint(); } });
      pick.addEventListener('change', () => { lane = pick.value; if (lane) { const f = EV.find(e => e.lanes[0] === lane); set([f.id]); } else paint(); });
      box.addEventListener('click', ev => { const b = ev.target.closest(K.PRESS); if (!b) return; const d = b.dataset; if (d.ask) set([ASK[d.ask][1][0]], +d.ask); else if (d.why) step(d.why); else if (d.step && b.classList.contains('sk-to')) { if (ask >= 0 && d.step !== best(cur())) ask = -1; step(d.step); } else if ('back' in d) { trail.pop(); paint(); card(); } else if (d.step) { const l = lane ? EV.filter(e => e.lanes.includes(lane)) : EV, i = l.indexOf(E[cur()]); set([l[(i + +d.step + l.length) % l.length].id]); } else press(b); });
      K.finder(q('.sk-find'), { label: 'Search 699 events', items: () => EV.map(e => e.item || (e.item = { n: e.title, g: LANE[e.lanes[0]][0], id: e.id, c: e.imp })), pick: h => pickEvent(h.id, 1) });
      K.onWidth(pic, draw); if (!M) draw(pic.clientWidth || 358); set([ASK[0][1][0]], 0);
      return { open: id => pickEvent(id, 1), nation: l => { pick.value = lane = l; set([EV.find(e => e.lanes[0] === l).id]); K.show(pic, 80); } };
    })();

    /* --------------------------------------------------------- the story */
    let story; K.near($('gi-story'), () => {
      story = K.reader($('gi-story'), {
        chapters: CH, key: 'gi-chapter', hint: t('Press an underlined phrase to read that event. Dotted names have a page of their own.'),
        paras: c => W().then(w => w.chapters[c.id].map(p => ({ html: rich(p, '', c.ev) }))), art: c => window.teyvatArt ? window.teyvatArt(c.id) : '',
        stop: id => ({ c: E[id].c, when: E[id].when, title: E[id].title }),
        note: async id => { const e = E[id], w = (await W()).events[id]; return `<p class="q-label">${esc(e.when)}</p><h4>${esc(e.title)}</h4>${paras(w.text)}${sure(e)}<button type="button" class="sk-go" data-event="${id}">${t('What caused it, and what came next')}</button>`; },
        press: b => press(b)
      }); later('story');
    });

    /* ---------------------------------------------------------- the wiki */
    let wiki; K.near($('gi-wiki'), () => {
      const box = K.mount($('gi-wiki'), `<div class="sk-find"></div><div class="q-tabs" role="group" aria-label="${t('Kind of page')}"><button type="button" data-tab="">${t('Start here')}</button>${Object.entries(TYPE).map(([k, v]) => `<button type="button" data-tab="${k}">${t(v[0])}</button>`).join('')}</div><div class="sk-index"></div><article class="gi-page"></article>`), page = box.querySelector('.gi-page'), list = box.querySelector('.sk-index'), seen = [];
      let tab = '', wide = false, at = '', back = {}, turn = 0;
      const score = e => e.ev.length + (back[e.id] ? back[e.id].length : 0);
      function shelf() {
        box.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
        const chip = e => `<button type="button" data-wiki="${e.id}" aria-pressed="${e.id === at}" style="--c:${LANE[e.land][1]}"><i></i>${esc(e.name)}</button>`, all = tab ? D.entries.filter(e => e.type === tab).sort((a, b) => score(b) - score(a)) : D.start.map(i => EN[i]).filter(Boolean), few = tab ? 10 : 12;
        list.innerHTML = wide && all.length > few ? ORDER.map(l => [l, all.filter(e => e.land === l)]).filter(r => r[1].length).map(([l, r]) => `<h4>${t(LANE[l][0])}</h4><div class="sk-chips">${r.map(chip).join('')}</div>`).join('') : `<div class="sk-chips">${all.slice(0, few).map(chip).join('')}${all.length > few ? `<button type="button" data-wide>${t(`All ${all.length}`)}</button>` : ''}</div>`;
      }
      async function open(id, o = {}) {
        const e = EN[id]; if (!e) return; if (o.keep && at) { seen.push(at); if (seen.length > 30) seen.shift(); } else if (!o.back) seen.length = 0; at = id; const mine = ++turn; shelf(); if (o.scroll) K.show(box.querySelector('.q-tabs'), 90);
        const p = seen[seen.length - 1], head = `${p ? `<button type="button" class="sk-back" data-back>${K.arrow(-1)}<span>${esc(EN[p].name)}</span></button>` : ''}<p class="q-label"><i style="--c:${LANE[e.land][1]}"></i>${t(TYPE[e.type][1])} · ${t(LANE[e.land][0])}</p><h3 tabindex="-1">${esc(e.name)}</h3>`; page.innerHTML = head + `<p class="gi-one">${rich(e.one).replace(/<[^>]+>/g, '')}</p><p class="q-label">${t('Loading…')}</p>`; if (o.scroll) { K.show(page, 90); page.querySelector('h3').focus({ preventScroll: true }); }
        try { const all = await W(); if (!back.done) { back = { done: 1 }; for (const k in all.entries) for (const m of new Set([...(all.entries[k].body + JSON.stringify(all.entries[k].facts)).matchAll(/\[\[([\w-]+)/g)].map(m => m[1]))) if (m !== k && EN[m]) (back[m] = back[m] || []).push(k); shelf(); } if (mine !== turn) return; const w = all.entries[id], b = (back[id] || []).slice().sort((x, y) => (back[y] || []).length - (back[x] || []).length), own = id.replace('-', '');
          page.innerHTML = head + `<p class="gi-one">${rich(e.one, id)}</p><div class="gi-body"><div class="gi-text">${paras(w.body, id)}</div><dl>${e.aka && e.aka.length ? `<div><dt>${t('Also called')}</dt><dd>${e.aka.map(esc).join(comma)}</dd></div>` : ''}${w.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${rich(v, id)}</dd></div>`).join('')}</dl></div>
            ${LANE[own] && own !== 'world' ? `<button type="button" class="sk-go" data-nation="${own}">${t('See its history on the timeline')}</button>` : ''}
            <div class="gi-cols">${e.ev.length ? `<div><h4>${t('On the timeline')}</h4>${many(e.ev, 5, i => to(i))}</div>` : ''}${w.told.length ? `<div><h4>${t('Told in the game')}</h4>${many(w.told, 5, i => `<button type="button" class="sk-to" data-quest="${i}">${esc(D.told[i] || i)}</button>`)}</div>` : ''}</div>
            ${b.length ? `<h4>${t('Pages that mention it')}</h4>${names(b.slice(0, 10))}` : ''}${src(w.src)}`; } catch (x) { console.error(x); if (mine === turn) page.innerHTML = head + sorry; }
      }
      box.addEventListener('click', ev => { const b = ev.target.closest(K.PRESS); if (!b) return; const d = b.dataset; if (d.tab != null) { wide = tab === d.tab ? !wide : false; tab = d.tab; shelf(); } else if ('wide' in d) { wide = true; shelf(); } else if ('back' in d) open(seen.pop(), { back: 1, scroll: 1 }); else if (d.wiki) { const top = b.closest('.sk-index'); if (top) wide = false; open(d.wiki, top ? { scroll: 0 } : { keep: 1, scroll: 1 }); } else press(b); });
      K.finder(box.querySelector('.sk-find'), { label: 'Search 525 pages', items: () => D.entries.map(e => e.item || (e.item = { n: e.name, g: TYPE[e.type][1], id: e.id, k: [...(e.aka || []), e.en || ''].join(' '), c: e.ev.length })), pick: h => open(h.id) });
      wiki = { open }; if (!later('wiki')) open('gnosis');
    });

    /* -------------------------------------------------------- the quests */
    let quests; K.near($('gi-quests'), () => {
      const fig = $('gi-quests'), box = K.mount(fig, `<div class="sk-pic gi-sky"><p class="q-label">${t('Loading…')}</p></div><div class="sk-find"></div><div class="q-tabs" role="group" aria-label="${t('What to follow')}">${[['thread', 'Threads'], ['who', 'People'], ['land', 'Nations']].map(([k, n]) => `<button type="button" data-tab="${k}">${t(n)}</button>`).join('')}</div><div class="sk-index"></div><div class="gi-path"></div>`);
      A().then(a => build(a)).catch(e => { console.error(e); box.querySelector('.gi-sky').innerHTML = sorry; });
      function build(a) {
        const S = a.stories, P = a.paths, who = a.people.map(p => ({ n: p.name, en: p.en, l: [...new Set(p.ids.map(i => a.by[i]))].filter(Boolean).sort((x, y) => x.n - y.n) })).sort((x, y) => y.l.length - x.l.length), KO = Object.keys(KIND), REG = REGION.map((l, r) => S.filter(s => s.r === r).sort((x, y) => KO.indexOf(x.kind) - KO.indexOf(y.kind) || x.n - y.n));
        const pic = box.querySelector('.gi-sky'), list = box.querySelector('.sk-index'); let tab = 'thread', wide = false, now = '', lit = [], at = null, hover = null, M, full = null;
        function draw(w) {
          const cols = w > 700 ? 8 : 4, cw = w / cols, r = cols === 8 ? 3.5 : 3, rh = cw + 34, pos = {}; let h = '', nm = '';
          REG.forEach((l, i) => { const cx = (i % cols + .5) * cw, cy = Math.floor(i / cols) * rh + cw / 2 + 2, b = K.bunch(l.length, r, Math.min(1.5, (cw / 2 - 5) / (r * Math.sqrt(l.length)))); l.forEach((s, k) => { pos[s.id] = [cx + b[k][0], cy + b[k][1]]; h += `<circle data-s="${s.id}" cx="${pos[s.id][0].toFixed(1)}" cy="${pos[s.id][1].toFixed(1)}" r="${r}" fill="${LANE[REGION[i]][1]}"/>`; }); nm += `<text x="${cx.toFixed(1)}" y="${(cy + cw / 2 + 17).toFixed(1)}" text-anchor="middle" fill="${LANE[REGION[i]][1]}">${t(LANE[REGION[i]][0])}</text>`; });
          M = { w, pos, r, H: Math.ceil(rh * (8 / cols)) }; pic.innerHTML = `<svg viewBox="0 0 ${w} ${M.H}" height="${M.H}" role="img" aria-label="${t('492 quests, a dot for each, in one bunch for each nation')}"><g class="dots">${h}</g>${nm}<g class="on"></g></svg>`; paint();
        }
        function paint() {
          if (!M) return; const g = pic.querySelector('.on'), xy = s => M.pos[s.id]; pic.querySelector('.dots').classList.toggle('dim', !!lit.length); let h = '';
          if (lit.length > 1 && lit.length < 40) { const p = lit.map(xy); h += `<path d="M${p.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#282828" stroke-width="1.4" stroke-linejoin="round"/>`; }
          lit.forEach(s => { const p = xy(s); h += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${M.r + 1.2}" fill="${LANE[REGION[s.r]][1]}" stroke="#282828" stroke-width="1.2"/>`; });
          const k = hover || at; if (k) { const p = xy(k); let n = k.title, tw = K.textWidth(n, 13, 500) + 16; while (tw > M.w - 6) { n = n.slice(0, -6) + '…'; tw = K.textWidth(n, 13, 500) + 16; } const x = Math.max(2, Math.min(M.w - tw - 2, p[0] - tw / 2)), y = p[1] - 38 < 0 ? p[1] + 13 : p[1] - 37; h += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${M.r + 3.5}" fill="${LANE[REGION[k.r]][1]}" stroke="#282828" stroke-width="2.4"/><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${tw.toFixed(1)}" height="25" rx="4" fill="#282828"/><text class="tag" x="${(x + tw / 2).toFixed(1)}" y="${(y + 17).toFixed(1)}" text-anchor="middle">${esc(n)}</text>`; }
          g.innerHTML = h;
        }
        const step = (s, more) => ({ id: s.id, w: REGION[s.r], c: LANE[REGION[s.r]][1], name: land(REGION[s.r]), meta: `${t(KIND[s.kind])}${s.era ? ' · ' + esc(s.era) : ''}`, title: s.title, why: first(s.body), ...more });
        const first = b => { const m = /^(?:Mr\.|Dr\.|[^.!?。！？])+?[.!?。！？][”’"']?(?=\s|$|[^\s.!?。！？”])/.exec(b.split('~~')[0]); return m ? m[0] : ''; };
        async function full1(s, here) {
          const q = await Q().catch(() => ({})), cast = who.filter(p => p.l.includes(s)).slice(0, 8), th = P.map((p, i) => [p, i]).filter(x => x[0].ids.some(i => a.by[i] === s) && 'thread:' + x[1] !== here);
          const link = s.era ? `<a href="https://teyvatica.com/lore/${s.id}" target="_blank" rel="noopener">Teyvatica</a>` : s.ids.map(i => { const x = q[i]; if (!x) return ''; const u = x.slug ? 'https://teyvatica.com/dialogue/' + x.slug : x.aza ? 'https://genshin.aza.gg/quest/' + i + '?l=en' : ''; return `<li>${u ? `<a href="${u}" target="_blank" rel="noopener">${esc(x.title)}</a>` : esc(x.title)}</li>`; }).join('');
          return `${s.body.split('~~').map(p => `<p>${esc(p)}</p>`).join('')}${s.routes ? `<h4>${t('How it can end')}</h4>${s.routes.map(([n, x]) => `<details class="gi-more"><summary>${esc(n)}</summary><p>${esc(x)}</p></details>`).join('')}<a class="sk-go" href="${s.guide}" target="_blank" rel="noopener">${t('Dialogue choices for each ending')}</a>` : ''}${s.related && a.by[s.related] ? `<h4>${s.note ? esc(s.note) : t('In the game')}</h4><button type="button" class="sk-to" data-quest="${s.related}">${esc(a.by[s.related].title)}</button>` : ''}${cast.length ? `<h4>${t('Who is in it')}</h4><div class="sk-chips gi-who">${cast.map(p => `<button type="button" data-cast="${who.indexOf(p)}">${esc(p.n)}</button>`).join('')}</div>` : ''}${th.length ? `<h4>${t('Threads that run through it')}</h4><div class="sk-chips gi-who">${th.map(([p, i]) => `<button type="button" data-thread="${i}">${esc(p.title)}</button>`).join('')}</div>` : ''}${link ? `<details class="gi-more gi-src"><summary>${t('Quests and sources')}</summary>${s.era ? `<p>${link}</p>` : `<ul>${link}</ul>`}</details>` : ''}`;
        }
        const path = K.Path(box.querySelector('.gi-path'), { body: id => { at = a.by[id]; paint(); return full1(a.by[id], now); }, unit: 'stories', press: b => press(b, 1) });
        const VIEW = {
          thread: i => ({ kind: t('Thread'), title: P[i].title, steps: P[i].ids.map(x => a.by[x]) }),
          cast: i => ({ kind: t('Person'), title: who[i].n, steps: who[i].l }),
          land: r => ({ kind: t('Nation'), title: land(REGION[r]), steps: REG[r] }),
        };
        function show(kind, k, o = {}) { const v = VIEW[kind](+k); now = kind + ':' + k; lit = v.steps; at = null; const n = new Set(lit.map(s => s.r)).size; path.view({ ...v, intro: `<p class="q-label">${t(`${lit.length} ${lit.length === 1 ? 'story' : 'stories'} in ${n} ${n === 1 ? 'nation' : 'nations'}`)}</p>`, steps: lit.map(s => step(s)), first: 7, at: o.open }, o); paint(); shelf(); if (o.pic) K.show(pic, 80); }
        async function one(id, o = {}) {
          const s = a.by[String(id).replace(/^q/, '')]; if (!s) return; const q = await Q().catch(() => ({})), x = q[s.ids[0]] || {}, i = P.findIndex(p => p.ids.some(j => a.by[j] === s)), l = i >= 0 ? P[i].ids.map(j => a.by[j]) : REG[s.r], n = l.indexOf(s), next = l.slice(n + 1, n + 5), some = next.length ? next : l.slice(Math.max(0, n - 4), n); now = 'quest:' + s.id; lit = i >= 0 ? l : []; at = s;
          const html = await full1(s, ''); path.view({ kind: [land(REGION[s.r]), T(KIND[s.kind]), x.label, x.v && (zh ? x.v + ' 版本' : 'Version ' + x.v)].filter(Boolean).map(esc).join(' · '), title: s.title, intro: `<div class="sk-body">${html}</div>`, steps: some.map((e, k) => step(e, k ? {} : { label: T(next.length ? 'What to read next' : 'What came before') })), first: 6 }, o); at = s; paint(); shelf();
        }
        function shelf() {
          box.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab)); const chip = (k, i, n, more, c) => `<button type="button" data-${k}="${i}" aria-pressed="${now === k + ':' + i}"${c ? ` style="--c:${c}"` : ''}>${c ? '<i></i>' : ''}${esc(n)}${more ? ` <small>${more}</small>` : ''}</button>`;
          const top = [0, 7, 5, 13, 6, 25], l = tab === 'thread' ? [...top, ...P.map((_, i) => i).filter(i => !top.includes(i))].map(i => chip('thread', i, P[i].title)) : tab === 'who' ? who.map((p, i) => chip('cast', i, p.n, p.l.length)) : REGION.map((g, r) => chip('land', r, land(g), REG[r].length, LANE[g][1])), few = { thread: 6, who: 8, land: 8 }[tab];
          list.innerHTML = `<div class="sk-chips">${(wide ? l : l.slice(0, few)).join('')}${!wide && l.length > few ? `<button type="button" data-wide>${t(tab === 'who' ? 'More people' : `All ${l.length} threads`)}</button>` : ''}</div>`;
        }
        const nearest = ev => { const r = pic.getBoundingClientRect(), x = (ev.clientX - r.left) * M.w / r.width, y = (ev.clientY - r.top) * M.w / r.width; let b = [24, null]; for (const s of S) { const p = M.pos[s.id], d = Math.hypot(p[0] - x, p[1] - y); if (d < b[0]) b = [d, s]; } return b[1]; };
        pic.addEventListener('click', ev => { const s = nearest(ev); hover = null; if (s) one(s.id); }); pic.addEventListener('pointermove', ev => { if (ev.pointerType === 'touch') return; const s = nearest(ev); if (s !== hover) { hover = s; pic.style.cursor = s ? 'pointer' : ''; paint(); } }); pic.addEventListener('pointerleave', () => { if (hover) { hover = null; paint(); } });
        box.addEventListener('click', ev => { const b = ev.target.closest('.q-tabs button, .sk-index button'); if (!b) return; const d = b.dataset; if (d.tab) { wide = tab === d.tab ? !wide : false; tab = d.tab; shelf(); } else if ('wide' in d) { wide = true; shelf(); } else { wide = false; for (const k of ['thread', 'cast', 'land']) if (d[k] != null) show(k, d[k]); } });
        const items = [...S.map(s => ({ n: s.title, g: LANE[REGION[s.r]][0], s: s.id, c: 2 })), ...who.map((p, i) => ({ n: p.n, k: p.en || '', g: 'Person', p: i, c: 4 })), ...P.map((p, i) => ({ n: p.title, g: 'Thread', th: i, c: 3 }))];
        K.finder(box.querySelector('.sk-find'), { label: 'Search a quest or a person', items: () => items, more: (q, again) => { if (full) return; full = 1; Q().then(x => { const have = new Set(items.map(i => i.n)); for (const i in x) if (!have.has(x[i].title) && a.by[i]) have.add(x[i].title), items.push({ n: x[i].title, g: 'Quest', s: i, c: 0 }); again(); }).catch(() => { full = null; }); }, pick: h => h.s ? one(h.s) : h.p != null ? show('cast', h.p) : show('thread', h.th) });
        K.onWidth(pic, draw); if (!M) draw(pic.clientWidth || 358); quests = { one, show }; if (!later('quests')) show('thread', 0);
      }
    });

    /* ------------------------------------- seven pieces of one person */
    K.near($('gnoses'), () => {
      // Story milestones, not travel dates. The two Sumeru deals happen in one act.
      const TURN = [
        ['The journey begins', '1001', 'One piece at home', 'The Tsaritsa already holds the Cryo Gnosis. The other six lie beyond her reach. In Inazuma, Ei has already left hers with Yae Miko.'],
        ['Mondstadt', '1003', 'An ambush at the cathedral', 'Signora waits until Dvalin is safe. The Fatui pin the Traveler down while she takes the Anemo Gnosis from Venti’s chest.'],
        ['Liyue', '1103', 'A deal at the bank', 'Childe is still trying to flush the Geo Archon out of hiding when his colleague has already secured a contract. Zhongli hands his Gnosis to Signora in person.'],
        ['Inazuma', '1204', 'The piece that goes missing', 'Yae Miko pays for the Traveler’s life with the Electro Gnosis. Scaramouche takes it and disappears. The Fatui have to send Childe looking for him.'],
        ['Sumeru', '1305', 'Two pieces, two prices', 'Nahida takes the Electro Gnosis from the defeated puppet. Dottore destroys his other selves for it. For the Dendro Gnosis he offers her knowledge about the world and the Descenders.'],
        ['Fontaine', '1405', 'The dragon keeps his authority', 'Focalors leaves the Hydro Gnosis to Neuvillette. He can give it to Arlecchino without losing the power his kind once wielded. The return of that power required the destruction of the divine throne.'],
        ['Natlan', '1504', 'The Captain takes a seat', 'Capitano came to challenge Mavuika. In the end he takes her place in the debt to Death. Mavuika survives the war, and the last Gnosis the Tsaritsa needs remains in Natlan.'],
        ['Irminsul', '1611', 'Seven days in the fire', 'Mavuika lets the Traveler carry her Gnosis through the barrier. Its fire consumes the corrupted tree. Nahida searches the remains and finds no trace of the piece.'],
        ['The vote', '1706', 'What six pieces can do', 'Anastasya can amplify her Cryo power enough to halt the Hallowing. The cost is her own life. The assembly’s vote passes, but only because she secretly ordered Pulcinella to rig it. The one piece that could finish the weapon is still missing.'],
        ['Zapolyarny Palace', '1707', 'A body remembers', 'The Traveler recognizes part of the beast as the Pyro Gnosis. When all seven pieces meet, a prism reveals the memory the Third Descender left for Anastasya. Together they free a second Anastasya, hidden under the palace by the man who loved her. In the last battle she puts all seven into one shot at heaven, and they shatter.']
      ];
      // Element, colour, turn at which Snezhnaya has it, and who holds it from which turn on.
      const G = [['Anemo', '#169a84', 1, [[0, 'Venti']]], ['Geo', '#c48a0d', 2, [[0, 'Zhongli']]], ['Electro', '#8a50cf', 4, [[0, 'Yae Miko'], [3, 'Scaramouche']]], ['Dendro', '#5a9a22', 4, [[0, 'Nahida']]], ['Hydro', '#2a62c9', 5, [[0, 'Focalors']]], ['Pyro', '#dd5027', 9, [[0, 'Mavuika'], [7, 'Lost in the fire']]], ['Cryo', '#3fa3cc', 0, [[0, 'The Tsaritsa']]]];
      const box = K.mount($('gnoses'), `<div class="sk-pic gi-lines"></div><div class="gi-turn" aria-live="polite"></div><div class="q-bar">${K.stepper('turning point', '')}</div>`), pic = box.firstElementChild, say = box.querySelector('.gi-turn'), num = box.querySelector('.sk-count'); let i = 3, M;
      const brief = s => esc(zh ? s : s.replace('The journey begins', 'The start').replace('Zapolyarny Palace', 'The palace'));
      function draw(w) {
        const wide = w > 700, n = TURN.length, L0 = wide ? 74 : 4, step = wide ? (w - L0 - 36) / (n - .14) : 48, a = k => (wide ? L0 : 78) + step * (k + .5), lane = wide ? 37 : (w - 104) / 7, v = k => (wide ? 26 : 14) + k * lane, base = wide ? v(6) + 26 : v(6) + 4, slot = G.map((g, k) => G.filter((q, j) => q[2] < g[2] || (q[2] === g[2] && j > k)).length), th = wide ? 7 : 5;
        const xy = (p, q) => wide ? `${p.toFixed(1)} ${q.toFixed(1)}` : `${q.toFixed(1)} ${p.toFixed(1)}`, end = a(n - 1) + step * .34, H = wide ? base + 52 : end + 40; let out = '', txt = '', bands = '';
        TURN.forEach((q, k) => { const p = a(k) - step / 2; bands += `<g class="col" data-n="${k}"><rect ${wide ? `x="${p.toFixed(1)}" y="0" width="${step.toFixed(1)}" height="${H}"` : `x="0" y="${p.toFixed(1)}" width="${w}" height="${step.toFixed(1)}"`}/></g>`; const s = T(q[0]); txt += wide ? `<text class="pl" data-n="${k}" x="${a(k).toFixed(1)}" y="${H - 6}" text-anchor="middle">${brief(s)}</text>` : `<text class="pl" data-n="${k}" x="${w - 8}" y="${(a(k) + 4).toFixed(1)}" text-anchor="end">${brief(s)}</text>`; });
        G.forEach((g, k) => {
          const join = a(g[2]), from = wide ? L0 : 70, s = base - slot[k] * th + (wide ? 0 : 0), inn = k === 6, d = inn ? `M${xy(from, v(6))}C${xy(from + step * .3, v(6))} ${xy(from + step * .3, s)} ${xy(from + step * .6, s)}L${xy(end - 8, s)}` : `M${xy(from, v(k))}L${xy(join - step * .42, v(k))}C${xy(join, v(k))} ${xy(join - step * .12, s)} ${xy(join + step * .34, s)}L${xy(end - 8, s)}`;
          const lost = k === 5; out += lost ? `<path d="M${xy(from, v(k))}L${xy(a(7), v(k))}" class="ln" stroke="${g[1]}"/><path d="M${xy(a(7), v(k))}L${xy(join - step * .42, v(k))}C${xy(join, v(k))} ${xy(join - step * .12, s)} ${xy(join + step * .2, s)}L${xy(end - 8, s)}" class="ln" stroke="${g[1]}" stroke-dasharray="2 9"/><path d="M${xy(a(9) + step * .1, s)}L${xy(end - 8, s)}" class="ln" stroke="${g[1]}"/>` : `<path d="${d}" class="ln" stroke="${g[1]}"/>`;
          txt += wide ? `<text class="el" x="${L0 - 10}" y="${(v(k) + 4).toFixed(1)}" text-anchor="end" fill="${g[1]}">${t(g[0])}</text>` : `<text class="el" transform="translate(${(v(k) + 4).toFixed(1)} 62) rotate(-60)" fill="${g[1]}">${t(g[0])}</text>`;
          g[3].forEach(([m, who]) => { const p = m ? a(m) - (k === 5 ? 0 : step * .16) : from; if (m) out += `<circle ${wide ? `cx="${p.toFixed(1)}" cy="${v(k).toFixed(1)}"` : `cx="${v(k).toFixed(1)}" cy="${p.toFixed(1)}"`} r="5" fill="#fff" stroke="${g[1]}" stroke-width="2.5"/>`; if (wide && !inn) txt += `<text class="wh" x="${(p + (m ? 2 : 2)).toFixed(1)}" y="${(v(k) - 8).toFixed(1)}">${t(who)}</text>`; });
        });
        const q = wide ? [end + 6, base - 3 * th] : [base - 3 * th, end + 6], star = (x, y, s) => `M${x} ${y - s}Q${x + s * .14} ${y - s * .14} ${x + s} ${y}Q${x + s * .14} ${y + s * .14} ${x} ${y + s}Q${x - s * .14} ${y + s * .14} ${x - s} ${y}Q${x - s * .14} ${y - s * .14} ${x} ${y - s}Z`;
        if (wide) txt += `<text class="wh" x="${(a(0) + step * .5).toFixed(1)}" y="${(base + 17).toFixed(1)}">${t('Held by Snezhnaya')}</text>`;
        M = { w, wide, a, step, H }; pic.innerHTML = `<svg viewBox="0 0 ${w} ${H.toFixed(0)}" height="${H.toFixed(0)}" role="img" aria-label="${t('Seven lines, one for each Gnosis. One by one they bend and run into Snezhnaya, and end together.')}">${bands}${out}<path d="${star(q[0], q[1], wide ? 25 : 21)}" fill="#f0b93c" stroke="#fff" stroke-width="3"/>${txt}</svg>`; mark();
      }
      function mark() { pic.querySelectorAll('[data-n]').forEach(n => n.classList.toggle('now', +n.dataset.n === i)); }
      function turn(n) { i = Math.max(0, Math.min(TURN.length - 1, n)); const q = TURN[i], k = G.filter(g => g[2] <= i).length; num.textContent = T(`${i + 1} of ${TURN.length}`); box.querySelector('[data-step="-1"]').disabled = !i; box.querySelector('[data-step="1"]').disabled = i === TURN.length - 1; say.innerHTML = `<p class="q-label">${t(q[0])} · ${t(`${k} of 7 in Snezhnaya`)}</p><h3>${t(q[2])}</h3><p>${t(q[3])}</p><button type="button" class="sk-go" data-quest="${q[1]}">${t('Read that quest')}</button>`; mark(); }
      pic.addEventListener('click', ev => { const r = pic.getBoundingClientRect(), p = M.wide ? (ev.clientX - r.left) * M.w / r.width : (ev.clientY - r.top) * M.w / r.width; turn(Math.round((p - M.a(0)) / M.step)); });
      box.addEventListener('click', ev => { const b = ev.target.closest(K.PRESS); if (b) b.dataset.step ? turn(i + +b.dataset.step) : press(b); });
      K.onWidth(pic, draw); if (!M) draw(pic.clientWidth || 358); turn(i);
    });

    /* ------------------------------------------------- links and buttons */
    const queue = {}; function later(k) { const f = queue[k]; delete queue[k]; if (f) { f(); return true; } return false; }
    const when = (k, have, fn) => { if (have) fn(); else { queue[k] = fn; K.show($('gi-' + k), 70); } };
    function press(b, inside) {
      const d = b.dataset;
      if (d.event) time.open(d.event); else if (d.nation) time.nation(d.nation);
      else if (d.chapter) when('story', story, () => story.go(d.chapter)); else if (d.wiki) when('wiki', wiki, () => wiki.open(d.wiki, { scroll: 1 }));
      else if (d.quest) when('quests', quests, () => quests.one(d.quest, inside ? { keep: 1, scroll: 1 } : { scroll: 1 }));
      else for (const k of ['thread', 'cast', 'land']) if (d[k] != null) when('quests', quests, () => quests.show(k, d[k], inside ? { keep: 1, scroll: 1 } : { pic: 1 }));
    }
    act = m => { const [k, v] = m.split(':'); if (k === 'ask') { root.querySelector(`[data-ask="${v}"]`).click(); K.show(root, 70); } else if (k === 'story' && !v) K.show($('gi-story'), 70); else press({ dataset: { [k === 'story' ? 'chapter' : k]: v } }); };
    // Addresses from the first version of this page still open the same thing.
    function open(h) {
      const m = /^#(story|event|wiki|quest|timeline|teyvat)(?:-([\w-]+))?$/.exec(h); if (!m) return; const [, k, id] = m;
      if (k === 'timeline') K.show(root, 70); else if (k === 'story') act('story' + (id && CH.some(c => c.id === id) ? ':' + id : '')); else if (k === 'event' && E[id]) time.open(id); else if (k === 'wiki') EN[id] ? act('wiki:' + id) : K.show($('gi-wiki'), 70); else if (id && (k === 'quest' || k === 'teyvat')) act('quest:' + id);
    }
    addEventListener('hashchange', () => open(location.hash)); open(location.hash); go();
  }
})();
