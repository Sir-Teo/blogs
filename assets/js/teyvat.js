(() => {
  'use strict';
  const root = document.getElementById('teyvat');
  if (!root) return;
  const $ = selector => root.querySelector(selector);
  const atlas = $('.ty-atlas');
  const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f'’".-]/g,'').toLowerCase();
  const regions = ['Mondstadt','Liyue','Inazuma','Sumeru','Fontaine','Natlan','Nod-Krai','Snezhnaya'];
  const colors = ['#70f2d2','#ffd077','#d0a6ff','#bcf18c','#81d6ff','#ff9872','#f1b8df','#bfeaff'];
  const kinds = { Journey:'Main story', History:'History', Character:'Characters', Tribe:'Tribes', World:'World quests', Hangout:'Hangouts', Event:'Events', Commission:'Commissions' };
  const labels = { WQ:'World quest', EQ:'Event', LQ:'Story quest', IQ:'Commission / errand', AQ:'Archon quest' };
  const icon = path => '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" aria-hidden="true">'+path+'</svg>';
  const spark = 'M0 -8 Q1 -1 6 0 Q1 1 0 8 Q-1 1 -6 0 Q-1 -1 0 -8Z';
  const repeat = (n,d) => Array.from({length:n},(_,i)=>'<path transform="rotate('+360*i/n+')" d="'+d+'"/>').join('');
  // Original miniature emblems. Each is drawn around (0,0), in a 40-unit square.
  const crests = [
    [-1,1].map(s=>'<path transform="scale('+s+' 1)" d="M0 16Q-2 3 -11 1Q-17 -1 -18 -12Q-14 -7 -9 -7Q-1 -6 0 1 M-15 -6Q-8 -3 -6 -3L-2 3 M-14 3Q-6 4 -5 10L-11 7"/>').join('')+'<path d="M0 -16L3 -10L0 -6L-3 -10Z"/>',
    '<path d="M0 -18L18 0L0 18L-18 0Z M-11 0L0 -11L11 0L0 11L-6 5L0 -1L4 3M-11 0L-7 4M0 -11L0 -6"/>',
    repeat(3,'M0 -4C-14 -3 -12 -18 2 -17Q-5 -13 3 -8Q9 -3 4 1')+'<circle r="2"/>',
    repeat(3,'M0 3Q-12 -4 0 -18Q10 -5 0 3L0 -10')+repeat(3,'M8 -4L14 -8'),
    '<path d="M0 -18C-3 -11 -14 -2 -14 4A14 14 0 0 0 14 4C14 -2 3 -11 0 -18Z M-14 4C-5 -7 8 -6 8 4A7 7 0 1 1 -5 0Q-3 -4 2 -2"/>',
    '<path d="M-3 16Q-18 10 -11 -6Q-10 1 -7 1Q-1 -5 -4 -18Q6 -13 6 -2L11 -7Q19 9 4 16Q10 8 0 2Q1 6 -3 9Q-6 12 -3 16Z"/>',
    '<path d="M7 -15A16 16 0 1 0 15 7A14 14 0 0 1 7 -15Z"/><path d="'+spark+'" transform="translate(8 -3)"/>',
    repeat(6,'M0 0V-18 M-5 -13L0 -9L5 -13 M0 -6L5 -3')
  ];
  async function load(url) {
    const response = await fetch(url);
    if (!response.ok) throw Error(response.status);
    return response.json();
  }
  // A link pressed before the atlas is ready goes to the figure at once and opens its story later.
  let early=null;
  const hold = e => {
    const link=e.target.closest('a.act[href="#teyvat"]');
    if(!link) return;
    e.preventDefault();
    early=link;
    root.scrollIntoView();
  };
  document.addEventListener('click',hold);
  Promise.all([load(root.dataset.src),load(root.dataset.quests)]).then(start).catch(error => {
    document.removeEventListener('click',hold);
    console.error(error);
    for (const fig of [root,document.getElementById('gnoses')]) {
      if (!fig) continue;
      fig.firstElementChild.hidden=true;
      window.figureFailed(fig);
    }
  });

  const pause = () => window.inTurn(() => {});
  async function start([{stories, paths, people}, quests]) {
    const portrait = p => `<span aria-hidden="true" class="ty-face" style="--px:${(p.slot%12)*100/11}%;--py:${Math.floor(p.slot/12)*10}%"></span>`;
    people.forEach((p,slot)=>{
      p.slot=slot;
      for(const id of p.ids) (quests[id].people ??= []).push(p);
    });
    const recap = new Map(stories.flatMap(s => s.ids.map(id=>[id,s])));
    const index = Object.keys(quests).map(id =>
      ({ids:[id], title:quests[id].title, kind:'Index', body:'', r:recap.get(id).r, story:recap.get(id)}))
      .sort((a,b)=>a.title.localeCompare(b.title,'en'));
    const aliases = [
      ['scaramouche','wanderer','balladeer','kuni kuzushi','kabukimono'],
      ['raiden shogun','ei','beelzebul'],['childe','tartaglia','ajax'],
      ['tsaritsa','anastasya'],['columbina','damselette'],['lord of the night','yohualtecuhtin'],
      ['morax','rex lapis','zhongli'],['venti','barbatos'],['nahida','kusanali','buer'],
      ['pierro','the jester'],['capitano','thrain'],['sandrone','marionette'],
      ['arlecchino','peruere','the knave'],['dottore','the doctor'],['signora','rosalyne'],
      ['teyvat chapter interlude','interlude chapter']
    ];
    const byId = new Map();
    await window.inTurns(stories.concat(index), s => {
      s.id = (s.kind==='Index'?'q':'')+s.ids[0];
      s.items = s.era ? [{label:s.era,title:s.title}] : s.ids.map(i=>quests[i]);
      const names=s.items.flatMap(q=>q.cast||[]).map(n=>normalize(n));
      function order(p) {
        if (normalize(s.title).startsWith(normalize(p.name.split(' ').at(-1))+' ')) return -1;
        const i=names.indexOf(normalize(p.name));
        return i<0 ? names.length : i;
      }
      s.people=[...new Set(s.items.flatMap(q=>q.people||[]))].sort((a,b)=>order(a)-order(b));
      s.keywords = normalize([...(s.routes||[]).flat(), ...s.people.flatMap(p=>p.en?[p.name,p.en]:[p.name]), s.title, s.body, regions[s.r], s.kind, ...s.ids, ...s.items.flatMap(q =>
        [q.title,q.label,...(q.cast||[]),...(q.parts||[])])].join(' '));
      const words = ' '+s.keywords.replace(/[^a-z0-9]+/g,' ')+' ';
      for(const names of aliases) {
        if(names.some(name=>words.includes(' '+name+' '))) s.keywords+=' '+names.join(' ');
      }
      byId.set(s.id,s);
    });
    people.forEach(p=>{
      p.count=new Set(p.ids.map(id=>recap.get(id))).size;
      // Translated data keeps the English name in "en", so either name finds a person.
      const name=normalize(p.en||p.name);
      p.terms=(p.en ? normalize(p.name)+' ' : '')+name+' '+(aliases.find(set=>set.includes(name))||[]).join(' ');
    });
    await pause();
    atlas.innerHTML = `
      <div class="ty-mast"><span><b>✧</b> Teyvat <i>/</i> Story atlas</span>
          <div class="ty-views" role="group" aria-label="Explore the atlas">
            <button data-view="map" aria-pressed="true">Star map</button>
            <button data-view="cast" aria-pressed="false">Cast</button>
            <button data-view="paths" aria-pressed="false">Threads</button>
          </div>
          <button type="button" data-action="expand" aria-label="Expand atlas" title="Expand atlas">${icon('<path d="M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15"/>')}</button>
      </div>
      <div class="ty-sky">
        <div class="ty-map" role="group" aria-label="Regions and story stars"></div>
        <section class="ty-shelf" hidden>
          <div class="ty-lookup"><input type="search" aria-label="Filter the gallery" autocomplete="off"><span role="status"></span></div>
          <div class="ty-gallery"></div>
        </section>
        <div class="ty-tip" hidden></div>
        <div class="ty-bottom"><span class="ty-route"></span><button data-action="clear" hidden>Clear ×</button><button data-action="reset">↺ &nbsp; Reset</button></div>
      </div>
      <div class="ty-controls">
        <label>${icon('<circle cx="10" cy="10" r="7"/><path d="M15 15L21 21"/>')}<input type="search" aria-label="Search every story and quest" placeholder="Search characters, quests…" autocomplete="off"></label>
        <div class="ty-tabs" role="group" aria-label="Story types">
          ${Object.entries({All:'All stories',...kinds,Index:'Index'}).map(([k,v])=>`<button data-kind="${k}">${v}</button>`).join('')}
        </div>
        <select class="ty-type" aria-label="Story type">
          ${Object.entries({All:'All stories',...kinds,Index:'Index'}).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}
        </select>
        <select class="ty-thread" aria-label="Follow a storyline"><option value="-1">Threads…</option>
          ${paths.map((p,i)=>`<option value="${i}">${esc(p.title)}</option>`).join('')}
        </select>
      </div>
      <div class="ty-book">
        <div class="ty-directory">
          <div class="ty-count" role="status"></div>
          <div class="ty-list" role="group" aria-label="Stories"></div>
        </div>
        <div class="ty-reader">
          <div class="ty-nav"><span></span><a class="ty-link" aria-label="Link to this story" title="Link to this story">${icon('<path d="M10 14l4-4m-7 0L4 13a5 5 0 007 7l3-3m-4-10l3-3a5 5 0 017 7l-3 3"/>')}</a><button data-action="prev" aria-label="Previous story">←</button><button data-action="next" aria-label="Next story">→</button></div>
          <div class="ty-page" tabindex="0" role="region" aria-label="Story text"></div>
        </div>
      </div>`;
    const map = $('.ty-map'), tip = $('.ty-tip'), list = $('.ty-list'), page = $('.ty-page');
    const input = $('.ty-controls input'), select = $('.ty-thread'), type = $('.ty-type');
    let region = -1, kind = 'All', path = -1, current = stories[0], results = stories;
    const trail=[];
    let dots = new Map(), person = null, view = 'map';
    const shelf=$('.ty-shelf'), lookup=$('.ty-lookup input'), gallery=$('.ty-gallery');
    const sortedPeople=[...people].sort((a,b)=>a.name.localeCompare(b.name,'en'));

    function browse() {
      const term=normalize(lookup.value.trim()), cast=view==='cast';
      const cards=cast ? sortedPeople.filter(p=>p.terms.includes(term)).map(p=>
        `<button data-person="${p.slot}">${portrait(p)}<strong>${esc(p.name)}</strong><small>${p.count} ${p.count===1?'story':'stories'}</small></button>`
      ) : paths.map((p,i)=>{
        const steps=p.ids.map(id=>byId.get(id));
        if(!normalize(p.title).includes(term) && !steps.some(s=>s.keywords.includes(term))) return '';
        const points=steps.map((s,j)=>[6+228*j/(steps.length-1), 8+s.r*4]);
        const line=`<svg viewBox="0 0 240 44" aria-hidden="true"><polyline points="${points.join(' ')}" stroke="#98b4d0" fill="none"/>
          ${steps.map((s,j)=>`<circle fill="${colors[s.r]}" cx="${points[j][0]}" cy="${points[j][1]}" r="3.6"/>`).join('')}</svg>`;
        return `<button data-path="${i}"><strong>${esc(p.title)}</strong>${line}
          <small>${regions[steps[0].r]} → ${regions[steps.at(-1).r]} · ${steps.length} stories</small></button>`;
      }).filter(Boolean);
      gallery.className='ty-gallery ty-grid-'+view;
      gallery.innerHTML=cards.join('')||'<span>No matches</span>';
      gallery.scrollTop=0;
      $('.ty-lookup span').textContent=cards.length+(cast?' characters':' threads');
    }
    function changeView(value) {
      view=value;
      map.hidden=view!=='map';
      tip.hidden=true;
      shelf.hidden=!map.hidden;
      root.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
      if(map.hidden) {
        lookup.value='';
        lookup.placeholder=view==='cast'?'Find a character…':'Find a thread or story…';
        browse();
      } else drawSky();
    }
    lookup.addEventListener('input',browse);
    const groups = regions.map((_,i)=>stories.filter(s=>s.r===i));

    function drawSky() {
      const w = map.clientWidth, h = map.clientHeight;
      const visible=new Set(results.map(s=>s.story||s));
      if (!w || !h) return;
      const narrow = w < 810, cols = narrow ? 4 : 8, step = w/cols;
      const u = Math.min(step/162, h/(narrow ? 375 : 260),1.28);
      const centers = regions.map((_,i) => ({
        x:step*((narrow && i>3 ? 7-i : i)+0.5),
        y:narrow ? h*(i>3 ? .69 : .255) + (i%2? -8:8) : h*[.45,.275,.463,.317,.49,.306,.435,.255][i]
      }));
      const curve = centers.map(({x,y},i)=>{
        if(!i) return `M${x} ${y}`;
        const p=centers[i-1], bend=narrow && i===4 ? step*.45 : (x-p.x)*.5;
        return `C${p.x+bend} ${p.y} ${x-(narrow && i===4 ? -bend:bend)} ${y} ${x} ${y}`;
      }).join(' ');
      let svg = `<svg width="${w}" height="${h}" aria-hidden="true"><defs>
        <radialGradient id="ty-halo"><stop stop-color="white" stop-opacity=".36"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
        <path id="ty-spark" d="${spark}"/></defs>
        <path d="${curve}" stroke="#e0d3aa" stroke-width="4" opacity=".18" fill="none"/>
        <path d="${curve}" stroke="#f8ecca" stroke-width="1.3" opacity=".9" fill="none"/>
        <path d="${curve}" stroke="white" stroke-width="2.4" stroke-dasharray="2 10" opacity=".8" fill="none"/>`;
      let buttons = '';
      dots = new Map();
      centers.forEach(({x,y},r)=>{
        const color=colors[r], group=groups[r];
        // Keep the main route nearest the crest. The outer ring holds short accounts.
        const rings=[group.filter(s=>s.kind==='Journey'),group.filter(s=>s.kind!=='Journey'&&!s.short),group.filter(s=>s.short)];
        let arcs='',stars='';
        rings.forEach((ring,k)=>ring.forEach((s,j)=>{
          const a=(-207+234*(j+.5)/ring.length)*Math.PI/180;
          const radius=[42,59,75][k]+Math.sin((j+1)*21+r)*2;
          const dx=Math.cos(a)*radius*u, dy=Math.sin(a)*radius*u;
          dots.set(s.id,{x:x+dx,y:y+dy});
          const main=s.kind==='Journey', selected=s===(current?.story||current);
          const lit=visible.has(s);
          const size=(selected ? 1.2 : main ? .87 : s.short ? .32 : .46)*Math.max(u,.52);
          arcs += !j?'M':'L';
          arcs += (x+dx)+' '+(y+dy)+' ';
          stars += `<g class="ty-star" data-star="${s.id}" transform="translate(${x+dx} ${y+dy})" opacity="${lit ? 1 : .19}">
            <circle r="${size*11}" fill="url(#ty-halo)"/>
            <use href="#ty-spark" transform="scale(${size})" fill="${main||selected?'#fffbd8':color}"/>
            ${selected?'<circle r="11" fill="none" stroke="#ffda86"/>':''}
            <circle r="${Math.max(2.9,(main?7:4)*u)}" fill="transparent"/></g>`;
        }));
        const hit=group.some(s=>visible.has(s));
        svg+=`<path fill="none" stroke="${color}" opacity="${hit ? .41 : .12}" d="${arcs}"/>${stars}`;
        buttons+=`<button data-region="${r}" aria-pressed="${region===r}" aria-label="${regions[r]}, ${group.length} stories"
          class="ty-seal ${(current?.story||current)?.r===r?'is-here':''} ${!hit?'is-faint':''}" style="left:${x}px;top:${y}px;--tone:${color};--d:${Math.max(36,62*u)}px">
          <svg viewBox="-34 -34 68 68" aria-hidden="true" fill="none" stroke="currentColor">
          <circle r="29" fill="#0c2047"/><circle r="26" opacity=".6"/><circle r="32" stroke-dasharray="1 5.28"/>
          <g fill="currentColor" stroke="none">${repeat(4,'M0 -34L3 -29L0 -24L-3 -29Z')}</g>
          <g stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">${crests[r]}</g></svg>
          <span>${regions[r]}</span></button>`;
      });
      if(path>=0 || person || input.value.trim()) {
        const points=Array.from(visible,s=>dots.get(s.id)).filter(Boolean);
        if(points.length>1 && points.length<36) {
          svg+=`<polyline fill="none" stroke="#ffdf95" stroke-width="1.6" opacity=".82" points="${points.map(p=>p.x+','+p.y).join(' ')}" pointer-events="none"/>`;
        }
      }
      const active=map.contains(document.activeElement) ? document.activeElement.dataset.region : null;
      map.innerHTML=svg+'</svg>'+buttons;
      if(active) $('[data-region="'+active+'"]').focus({preventScroll:true});
      tip.hidden=true;
    }
    function filter(keep, preserveTrail=false) {
      if(!preserveTrail) trail.length=0;
      const query=normalize(input.value.trim()).split(/\s+/).filter(Boolean);
      // Short names like Ei would otherwise match words like “their”.
      const matches = s => query.every(q => quests[q] ? s.ids.includes(q) : /^[a-z0-9]{2}$/.test(q)
        ? s.keywords.split(/[^a-z0-9]+/).includes(q)
        : s.keywords.includes(q));
      const pool=path>=0 ? paths[path].ids.map(i=>byId.get(i)) : kind==='Index' ? index : stories;
      results=pool.filter(s=>(region<0 || region===s.r) && (kind==='All'||kind===s.kind) && (!person || s.people.includes(person)) && matches(s));
      current=results.includes(keep)?keep:results[0];
      select.value=String(path);
      type.value=kind;
      root.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===kind && path<0));
      $('[data-action=clear]').hidden=!person;
      $('.ty-route').textContent=person?person.name:path>=0?paths[path].title:region>=0?regions[region]:query.length?'Search results':kind==='Index'?'Quest index':kind==='All'?`${stories.length} stories  ·  ${paths.length} threads`:kinds[kind];
      $('.ty-count').textContent=results.length.toLocaleString('en-US')+' '+(results.length===1?'entry':'entries')+(person?' · '+person.name:'')+(region>=0?' in '+regions[region]:'');
      list.innerHTML=results.map((s,i)=>`<button data-open="${s.id}" tabindex="-1" style="--tone:${colors[s.r]||'#b9c3d4'}">
        <span>${String(i+1).padStart(2,'0')}</span><span>${esc(s.title)}<small>${esc(s.body ? regions[s.r]+' · '+kinds[s.kind] : 'Index · '+labels[s.items[0].type])}</small></span></button>`).join('');
      list.scrollLeft=list.scrollTop=0;
      show();
    }
    function revealRow() {
      const row=list.querySelector('[aria-current]');
      if(!row) return;
      const y=row.offsetTop, x=row.offsetLeft;
      if(x<list.scrollLeft || x+row.offsetWidth>list.scrollLeft+list.clientWidth) list.scrollLeft=x;
      if(y<list.scrollTop || y+row.offsetHeight>list.scrollTop+list.clientHeight) list.scrollTop=y-list.clientHeight/3;
    }
    // One list row is in the tab order at a time. Arrow keys move between rows.
    function setTabStop(row) {
      list.querySelector('[tabindex="0"]')?.setAttribute('tabindex','-1');
      row?.setAttribute('tabindex','0');
    }
    function show() {
      const i=results.indexOf(current), s=current;
      list.querySelector('[aria-current]')?.removeAttribute('aria-current');
      list.children[i]?.setAttribute('aria-current','true');
      setTabStop(list.children[i]);
      revealRow();
      $('[data-action=prev]').disabled=i<=0;
      $('[data-action=next]').disabled=i<0||i===results.length-1;
      $('.ty-link').hidden=!s;
      if(s) $('.ty-link').href='#teyvat-'+s.id;
      drawSky();
      page.scrollTop=0;
      if(!s) {
        $('.ty-nav span').textContent='No matches';
        page.innerHTML='<p>Try another name, or <button data-action="reset">reset the atlas</button>.</p>';
        return;
      }
      $('.ty-nav span').textContent=(s.story?'Quest index':regions[s.r]+'  /  '+kinds[s.kind])+'  ·  '+(i+1)+' of '+results.length;
      const lead=s.items[0], story=s.story||s;
      const target=byId.get(s.related);
      const connection=s.note ? `<div class="ty-note" style="--tone:${colors[target.r]}">
        <div>${esc(s.note)}</div>
        <button data-story="${target.id}"><svg width="25" height="25" viewBox="-21 -21 42 42" stroke="currentColor" fill="none" stroke-width="1.8" aria-hidden="true">${crests[target.r]}</svg>${esc(target.title)} →</button>
      </div>` : '';
      const choices=story.routes?`<div class="ty-choices" style="--tone:${colors[s.r]}">
        <div>Alternate endings · ${story.routes.length}</div>
        ${story.routes.map(([route,outcome],n)=>`<details ${n?'':'open'}><summary>${esc(route)}</summary><p>${esc(outcome)}</p></details>`).join('')}
        <a href="${story.guide}" target="_blank" rel="noopener">Dialogue choices for each ending ↗</a>
      </div>`:'';
      const more=s.people.length-4;
      const portraits=s.people.map(p=>`<button data-person="${p.slot}" title="Follow ${esc(p.name)} through ${p.count} stories">${portrait(p)}${esc(p.name)}</button>`).join('');
      const related=paths.map((p,j)=>p.ids.includes(story.id)?`<button data-path="${j}" aria-pressed="${j===path}">${esc(p.title)}</button>`:'').join('');
      const cast=[...new Set(s.items.flatMap(q=>q.cast||[]))].filter(n=>!s.people.some(p=>(' '+p.terms+' ').includes(' '+normalize(n)+' '))).slice(0,8);
      const links=s.era ? `<a href="https://teyvatica.com/lore/${s.id}" target="_blank" rel="noopener">Teyvatica · ${esc(s.id.replaceAll('-',' '))} ↗</a>` : s.items.map((q,j)=>{
        const url=q.slug?'https://teyvatica.com/dialogue/'+q.slug:q.aza?'https://genshin.aza.gg/quest/'+s.ids[j]+'?l=en':'';
        return `<div>${url?`<a href="${url}" target="_blank" rel="noopener">${esc(q.title)} ↗</a>`:`<span>${esc(q.title)}</span>`}
          ${q.parts?.length?'<small>'+q.parts.map(esc).join(' · ')+'</small>':''}</div>`;
      }).join('');
      const track=path<0 ? '' : '<div class="ty-track" role="group" aria-label="Thread progress">'+results.map((item,n)=>
        `<button data-open="${item.id}" aria-label="${esc(item.title)}" title="${esc(item.title)}" aria-current="${item===s}" style="--tone:${colors[item.r]}">${n+1}</button>`).join('')+'</div>';
      page.innerHTML=`
        ${trail.length?`<button class="ty-back" data-action="back">← Back to ${esc(trail.at(-1).current.title)}</button>`:''}
        ${track}
        <div class="ty-banner" style="--bx:${s.r%2*100}%;--by:${Math.floor(s.r/2)*100/3}%;--tone:${colors[s.r]}">
        <div class="ty-meta">${esc([lead.label, s.body && lead.title!==s.title ? lead.title : '', lead.v?'v'+lead.v:''].filter(Boolean).join(' · '))}</div>
        <div class="ty-title" role="heading" aria-level="2" aria-live="polite">${esc(s.title)}</div>
        </div>
        ${portraits?`<div class="ty-speakers" role="group" aria-label="Follow a character">
          ${portraits}${more>0?`<button data-action="speakers" data-total="${more}" aria-expanded="false">+${more} more</button>`:''}
        </div>`:''}
        ${s.story?`<div class="ty-related"><button data-story="${story.id}">Part of · ${esc(story.title)} →</button></div>`:''}
        ${story.body.split('~~').map(t=>'<p>'+esc(t)+'</p>').join('')}
        ${cast.length?'<div class="ty-cast">Voices &nbsp; '+cast.map(name=>`<button data-name="${esc(name)}">${esc(name)}</button>`).join(' · ')+'</div>':''}
        ${choices}
        ${connection}
        ${related?'<div class="ty-related">'+related+'</div>':''}
        ${s.era ? `<div class="ty-related"><button data-story="${s.related}">In the game · ${esc(byId.get(s.related).title)} →</button></div>` : ''}
        <details ${s.body?'':'open'}><summary>${s.era ? 'Historical source' : (s.ids.length>1?'Quests and sources · '+s.ids.length:'Quest source')}</summary>${links}</details>
        ${results[i+1]?`<button class="ty-continue" data-action="next">Next &nbsp; ${esc(results[i+1].title)} →</button>`:''}`;
    }
    function reset() {
      person=null;
      region=path=-1;
      kind='All';
      input.value='';
    }
    function step(delta) {
      const next=results[results.indexOf(current)+delta];
      if(next) {current=next; show();}
    }
    function focusReader() {
      const nav=$('.ty-nav').getBoundingClientRect();
      if(nav.bottom>innerHeight-110 || nav.top<$('.ty-mast').offsetHeight) $('.ty-book').scrollIntoView({block:'start'});
    }
    function follow(i) {
      if(view!=='map') changeView('map');
      reset();
      path=Number(i);
      filter();
      focusReader();
    }
    function setKind(value) {
      path=-1;
      kind=value;
      filter();
    }
    type.addEventListener('change',()=>setKind(type.value));
    function search(name) {
      reset();
      input.value=name;
      filter();
    }
    function expand() {
      const reading=atlas.scrollTop>0;
      const open=atlas.classList.toggle('ty-expanded');
      document.documentElement.classList.toggle('ty-lock',open);
      const b=$('[data-action=expand]');
      b.title=open?'Close expanded atlas':'Expand atlas';
      b.setAttribute('aria-label',b.title);
      b.innerHTML=open?'×':icon('<path d="M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15"/>');
      atlas.scrollTop=0;
      if(!open) (reading ? $('.ty-book') : root).scrollIntoView();
    }
    atlas.addEventListener('click',e=>{
      const target=e.target.closest('button,[data-star]');
      if(!target) return;
      const d=target.dataset;
      if(d.view) {
        changeView(d.view);
        atlas.scrollTop=0;
      }
      if(d.action==='speakers') {
        const open=target.parentNode.classList.toggle('ty-all-speakers');
        target.setAttribute('aria-expanded',String(open));
        target.textContent=open?'Show fewer':'+'+d.total+' more';
      }
      if(d.person) {
        const previous=current?.story||current;
        reset();
        person=people[Number(d.person)];
        changeView('map');
        filter(previous);
        focusReader();
      }
      if(d.action==='back' && trail.length) {
        const state=trail.pop();
        ({region,kind,path,person}=state);
        input.value=state.query;
        filter(state.current,true);
        page.scrollTop=state.top;
        page.focus({preventScroll:true});
        focusReader();
      }
      if(d.action==='clear') { person=null; filter(current); }
      if(d.action==='reset'){reset();changeView('map');filter();}
      if(d.action==='expand') expand();
      if(d.action==='next'||d.action==='prev') {
        const wasPage=page.contains(target);
        step(d.action==='next'?1:-1);
        if(wasPage) {
          page.focus({preventScroll:true});
          focusReader();
        }
      }
      if(d.region) {
        const r=Number(d.region);
        const again=r===region;
        if(path>=0) reset();
        region=again?-1:r;
        filter();
        $('[data-region="'+r+'"]').focus({preventScroll:true});
        focusReader();
      }
      if(d.kind) setKind(d.kind);
      if(d.path) follow(d.path);
      if(d.name) {
        search(d.name);
        focusReader();
      }
      if(d.open||d.star||d.story) {
        const s=byId.get(d.open||d.star||d.story);
        if(d.story) {
          trail.push({region,kind,path,person,current,query:input.value,top:page.scrollTop});
          reset();
          filter(s,true);
          page.focus({preventScroll:true});
        }
        else if(!results.includes(s)){reset();filter(s);}
        else {current=s;show();}
        if(d.star||d.story) focusReader();
        // A click made with the keyboard has no detail. Go to the story text.
        if(target.closest('.ty-track') || (e.detail===0 && list.contains(target))) page.focus({preventScroll:true});
      }
      // Stars cannot take focus and some buttons disappear when used. Without
      // focus in the atlas, its arrow and Escape keys stop working.
      if(d.person || d.path || !atlas.contains(document.activeElement)) page.focus({preventScroll:true});
    });
    map.addEventListener('pointermove',e=>{
      const hit=e.target.closest('[data-star]');
      tip.hidden=!hit;
      if(!hit) return;
      const s=byId.get(hit.dataset.star), point=dots.get(s.id);
      tip.textContent=s.title;
      tip.style.left=Math.min(map.clientWidth-tip.offsetWidth-8,Math.max(8,point.x-tip.offsetWidth/2))+'px';
      tip.style.top=(point.y+map.offsetTop-tip.offsetHeight-12)+'px';
    });
    map.addEventListener('pointerleave',()=>tip.hidden=true);
    input.addEventListener('input',()=>{
      person=null;
      region=path=-1;
      if(kind!=='Index') kind='All';
      filter();
    });
    select.addEventListener('change',()=>follow(select.value));
    list.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey) return;
      const rows=[...list.children], i=rows.indexOf(document.activeElement);
      const row={ArrowUp:rows[i-1],ArrowDown:rows[i+1],Home:rows[0],End:rows.at(-1)};
      if(i<0 || !(e.key in row)) return;
      e.preventDefault();
      if(!row[e.key]) return;
      setTabStop(row[e.key]);
      row[e.key].focus();
    });
    atlas.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey) return;
      if(e.key==='Escape' && view!=='map') { changeView('map'); return; }
      if(e.key==='Escape' && atlas.classList.contains('ty-expanded')) expand();
      if(e.target.matches('select,input') || view!=='map') return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight') {
        e.preventDefault();
        step(e.key==='ArrowRight'?1:-1);
        if(list.contains(document.activeElement)) list.querySelector('[aria-current]').focus({preventScroll:true});
      }
    });
    document.querySelectorAll('a.act[href="#teyvat"]').forEach(link=>link.addEventListener('click',e=>{
      e.preventDefault();
      if(view!=='map') changeView('map');
      if(link.dataset.path) follow(link.dataset.path);
      else {
        reset();
        filter(byId.get(link.dataset.story));
      }
      $('.ty-book').scrollIntoView({behavior:'instant'});
      page.focus({preventScroll:true});
    }));
    function openLink() {
      const s=byId.get(location.hash.replace(/^#teyvat-/,''));
      if(!s) return;
      if(view!=='map') changeView('map');
      reset();
      if(s.kind==='Index') kind='Index';
      filter(s);
      $('.ty-book').scrollIntoView({behavior:'instant'});
    }
    window.addEventListener('hashchange',openLink);
    function buildGnoses() {
      const board=document.querySelector('#gnoses .gn-board');
      if(!board) return;
      // Story milestones, not travel dates. The two Sumeru deals happen in one act.
      const turns=[
        ['The journey begins','1001','One piece at home','The Tsaritsa already holds the Cryo Gnosis. The other six lie beyond her reach. In Inazuma, Ei has already left hers with Yae Miko.'],
        ['Mondstadt','1003','An ambush at the cathedral','Signora waits until Dvalin is safe. The Fatui pin the Traveler down while she takes the Anemo Gnosis from Venti’s chest.'],
        ['Liyue','1103','A deal at the bank','Childe is still trying to flush the Geo Archon out of hiding when his colleague has already secured a contract. Zhongli hands his Gnosis to Signora in person.'],
        ['Inazuma','1204','The piece that goes missing','Yae Miko pays for the Traveler’s life with the Electro Gnosis. Scaramouche takes it and disappears. The Fatui have to send Childe looking for him.'],
        ['Sumeru','1305','Two pieces, two prices','Nahida takes the Electro Gnosis from the defeated puppet. Dottore destroys his other selves for it. For the Dendro Gnosis he offers her knowledge about the world and the Descenders.'],
        ['Fontaine','1405','The dragon keeps his authority','Focalors leaves the Hydro Gnosis to Neuvillette. He can give it to Arlecchino without losing the power his kind once wielded. The return of that power required the destruction of the divine throne.'],
        ['Natlan','1504','The Captain takes a seat','Capitano came to challenge Mavuika. In the end he takes her place in the debt to Death. Mavuika survives the war, and the last Gnosis the Tsaritsa needs remains in Natlan.'],
        ['Irminsul','1611','Seven days in the fire','Mavuika lets the Traveler carry her Gnosis through the barrier. Its fire consumes the corrupted tree. Nahida searches the remains and finds no trace of the piece.'],
        ['The vote','1706','What six pieces can do','Anastasya can amplify her Cryo power enough to halt the Hallowing. The cost is her own life. The assembly’s vote passes, but only because she secretly ordered Pulcinella to rig it. The one piece that could finish the weapon is still missing.'],
        ['The Armory Palace','1707','A body remembers','The Traveler recognizes part of the beast as the Pyro Gnosis. When all seven pieces meet, a prism reveals the memory the Third Descender left for Anastasya. Together they free a second Anastasya, hidden under the palace by the man who loved her. In the last battle she puts all seven into one shot at heaven, and they shatter.']
      ];
      // The portrait is a key figure in the route. Hydro starts with Focalors.
      const pieces=[
        ['Anemo','Venti',1,'Signora','1003','Anemo leaves by force','Venti has just given Dvalin the freedom to choose his own path when Signora traps the bard’s feet in ice. She gets the first of the six foreign pieces before the Traveler even knows what to call it.'],
        ['Geo','Zhongli',2,'Signora','1706','The clause Zhongli kept secret','The price of the Geo Gnosis includes a contingency. If Anastasya dies opposing the Heavenly Principles, her nation will work with Liyue to put the collection in Morax’s hands. It never comes to that. Zhongli still keeps his word and lends her his power in the last battle.'],
        ['Electro','Raiden Shogun',4,'Dottore','1305','The longest route','Ei leaves her Gnosis with Yae Miko. Yae gives it to Scaramouche to save the Traveler. He uses it to become a god. Nahida takes it back and makes Dottore destroy his other segments in exchange for it.'],
        ['Dendro','Nahida',4,'Dottore','1305','Knowledge for knowledge','The Akasha once relied on this Gnosis. With the network about to close, Nahida can afford to trade it for answers. The Fatui’s list of outsiders includes the Traveler and leaves out their sibling.'],
        ['Hydro','Neuvillette',5,'Arlecchino','1405','The piece Furina never had','Arlecchino approaches Furina expecting to find a Gnosis. It passes instead from Focalors to Neuvillette, who gives it to Arlecchino after Skirk identifies what the little object is made of.'],
        ['Pyro','Mavuika',9,'Traveler','1707','The piece inside the beast','Burning Irminsul frees a remnant of the Third Descender. The Gnosis gives it a body that the Tsaritsa sees as a beast. Only after she has killed it does the Traveler see the missing piece for what it is.'],
        ['Cryo','Anastasya',0,'Anastasya','1706','The piece that stayed home','The Tsaritsa can channel the other Gnoses through her own element. She has already tested the limits of this power against Life and Death. It can buy Snezhnaya a little more time.']
      ];
      const tone=i=>colors[i===6?7:i];
      const positions=pieces.map(([,name])=>people.find(p=>(p.en||p.name)===name||p.name===(window.zhT||String)(name)));
      let turn=8, selected=-1;
      board.innerHTML=`
        <div class="gn-head"><span>Seven Gnoses</span><strong></strong></div>
        <div class="gn-chart">
          <div class="gn-lines"></div>
          <div class="gn-prism">
            <svg viewBox="-50 -50 100 100" aria-hidden="true">
              <g fill="none" stroke="currentColor" stroke-width=".8">
                <circle r="45" stroke-dasharray="1 4"/><circle r="40"/>
                ${repeat(7,'M0 -45 L16 -14 L0 15 L-16 -14Z')}
                <path d="M0 -32L19 0L0 32L-19 0Z" fill="#101e38" stroke-width="1.4"/>
              </g><path d="${spark}" fill="currentColor" transform="scale(2.2)"/>
            </svg><span>Snezhnaya</span>
          </div>
          ${pieces.map(([element],i)=>`<button data-gn="${i}" style="--tone:${tone(i)}">
            ${portrait(positions[i])}<span>${element}</span><b></b></button>`).join('')}
        </div>
        <div class="gn-step">
          <button data-move="-1" aria-label="Previous turning point">←</button>
          <div><label for="gn-slider"></label><input id="gn-slider" type="range" aria-label="Story turning point" min="0" max="${turns.length-1}" step="1"></div>
          <button data-move="1" aria-label="Next turning point">→</button>
        </div>
        <div class="gn-copy" aria-live="polite"></div>`;
      const slider=board.querySelector('input'), chart=board.querySelector('.gn-chart');
      function update(){
        const [place,id,title,text]=turns[turn];
        const count=pieces.filter(row=>turn>=row[2]).length;
        board.querySelector('strong').textContent=count+' of 7 secured';
        board.querySelector('label').textContent=(turn+1)+' / '+turns.length+' · '+place;
        slider.value=turn;
        slider.setAttribute('aria-valuetext',place);
        board.querySelector('[data-move="-1"]').disabled=turn===0;
        board.querySelector('[data-move="1"]').disabled=turn===turns.length-1;
        chart.querySelectorAll('button').forEach((b,i)=>{
          const [element,name,at,via]=pieces[i];
          const status=turn>=at ? (i===6?'Tsaritsa':'via '+via) :
            i===2 ? (turn>=3?'Scaramouche':'Yae Miko') : i===4?'Focalors':i===5 && turn>=7?'Missing':name;
          b.setAttribute('aria-pressed',selected===i);
          b.setAttribute('aria-label',element+' · '+status+' · '+(turn>=at?'secured':'outstanding'));
          b.querySelector('b').textContent=status;
        });
        const [link,heading,copy]=selected<0?[id,title,text]:pieces[selected].slice(4);
        board.querySelector('.gn-copy').innerHTML=`<div>${esc(heading)}</div><p>${esc(copy)}</p>
          <button data-jump="${link}">${esc(byId.get(link).title)} →</button>
          ${selected>=0?'<button data-back>Back to timeline</button>':''}`;
        drawLines();
      }
      function drawLines(){
        const end=chart.querySelector('.gn-prism');
        const x=end.offsetLeft+end.offsetWidth/2, y=end.getBoundingClientRect().top-chart.getBoundingClientRect().top+end.firstElementChild.clientHeight/2;
        const lines=Array.from(chart.querySelectorAll('button'),(b,i)=>{
          const start=b.querySelector('span:nth-child(2)').offsetLeft+b.querySelector('span:nth-child(2)').offsetWidth+8;
          const row=b.offsetTop+b.offsetHeight/2, stop=b.offsetWidth;
          const path=`M${start} ${row}H${stop} C${stop+(x-stop)*.58} ${row},${x-(x-stop)*.48} ${y},${x} ${y}`;
          const lit=turn>=pieces[i][2];
          return `<g stroke="${tone(i)}" opacity="${selected<0||selected===i?1:.36}">
            <path d="${path}" fill="none" stroke-width="${selected===i?3:1.8}" ${lit?'':'stroke-dasharray="3 5" opacity=".55"'}/>
            <circle cx="${stop}" cy="${row}" r="3.2" fill="${lit?tone(i):'#0b182b'}"/></g>`;
        });
        chart.querySelector('.gn-lines').innerHTML='<svg width="100%" height="100%" aria-hidden="true">'+lines.join('')+'</svg>';
      }
      slider.addEventListener('input',()=>{turn=Number(slider.value);selected=-1;update();});
      board.addEventListener('click',e=>{
        const b=e.target.closest('button');
        if(!b) return;
        if(b.dataset.jump) {
          changeView('map');
          reset();
          filter(byId.get(b.dataset.jump));
          $('.ty-book').scrollIntoView({behavior:'instant'});
          page.focus({preventScroll:true});
          return;
        }
        if(b.dataset.move) turn+=Number(b.dataset.move);
        selected=b.dataset.gn && selected!==Number(b.dataset.gn) ? Number(b.dataset.gn) : -1;
        update();
        if(b.hasAttribute('data-back')) slider.focus({preventScroll:true});
      });
      update();
      new ResizeObserver(drawLines).observe(chart);
    }
    await pause();
    filter();
    openLink();
    root.classList.add('ready');
    document.removeEventListener('click',hold);
    if(early) early.click();
    window.whenNear(document.getElementById('gnoses'), buildGnoses);
    new ResizeObserver(drawSky).observe(map);
    new ResizeObserver(revealRow).observe(list);
  }
})();
