/* One frozen set of credits, five views. The two song colours stay fixed across
   the comparison figures. All counts come from the same show × song matrix. */
(function () {
  'use strict';
  const figure = id => document.getElementById('vc-' + id);
  if (!figure('duet')) return;
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (en, cn) => zh ? cn : en;
  const number = n => n.toLocaleString('en-US');
  const sum = ns => ns.reduce((a, b) => a + b, 0);
  const A = '映山红', B = '月亮代表我的心';
  const names = [A, B];
  const sign = x => x < 0 ? '−' + (-x) : x > 0 ? '+' + x : '0';
  const node = (parent, tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    parent.append(e);
    return e;
  };
  const div = (p, cls, text) => node(p, 'div', cls, text);
  const label = (e, value) => e.setAttribute('aria-label', value);
  const live = p => {
    const e = div(p, 'q-say');
    e.setAttribute('role', 'status');
    return e;
  };
  const button = (p, cls, text, click) => {
    const e = node(p, 'button', cls, text);
    e.type = 'button';
    e.onclick = click;
    return e;
  };
  function tabs(p, labels, change) {
    const row = div(p, 'q-tabs');
    const set = i => Array.from(row.children).forEach((el, j) =>
      el.setAttribute('aria-pressed', String(j === i)));
    labels.forEach((title, i) => button(row, '', title, () => { set(i); change(i); }));
    set(0);
    return set;
  }
  function responsive(e, draw) {
    let last = 0;
    const update = () => {
      if (e.clientWidth && last !== e.clientWidth) draw(last = e.clientWidth);
    };
    update();
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => e.isConnected ? update() : ro.disconnect());
      ro.observe(e);
    }
  }
  async function load(key, id) {
    if (window.embeddedVC) return window.embeddedVC[key];
    const r = await fetch(figure(id).dataset.src);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  let shows, songs, charts, titles, counts, totals, ordered, credits;
  function pick(p, text, select) {
    const el = node(p, 'select', 'q-pick');
    label(el, text);
    for (const i of ordered) el.add(new Option(shows[i][0], i));
    el.onchange = () => select(+el.value);
    return el;
  }
  const lead = gap => {
    if (!gap) return t('The two songs are tied.', '两首歌打平。');
    const n = Math.abs(gap), winner = names[+(gap < 0)];
    return t(winner + ' leads by ' + n + (n === 1 ? ' cover.' : ' covers.'),
      '《' + winner + '》领先 ' + n + ' 次。');
  };

  // A slot spans two degrees. Lines from the same programme meet at a shared root.
  function duet(p) {
    const row = div(p, 'vc-rings');
    const pt = (a, r) => {
      const rad = a * Math.PI / 180;
      return (170 + r * Math.sin(rad)).toFixed(2) + ' ' + (170 - r * Math.cos(rad)).toFixed(2);
    };
    const rings = names.map((name, k) => {
      const disc = div(row, 'vc-disc vc-' + k);
      const strokes = [];
      let cursor = 0;
      for (const [i, n] of songs[name][1]) {
        const mid = cursor * 2 + n;
        const start = 'M' + pt(mid - 45, 75) + 'C' + pt(mid - 14, 94) + ' ';
        let d = '', ticks = '';
        for (let j = 0; j < n; j++) {
          const end = 2 * cursor++ + 1;
          d += start + pt(end - 26, 142) + ' ' + pt(end, 155);
          ticks += 'M' + pt(end, 159) + 'L' + pt(end, 165);
        }
        strokes.push('<g data-show="' + i + '"><path d="' + d +
          '"/><path stroke-width="2.5" d="' + ticks + '"/></g>');
      }
      let empty = '';
      while (cursor < 180) {
        const a = 2 * cursor++ + 1;
        empty += 'M' + pt(a, 159) + 'L' + pt(a, 165);
      }
      disc.innerHTML = '<svg aria-hidden="true" viewBox="0 0 340 340" fill="none" stroke="currentColor" stroke-width="1.65">' +
        strokes.join('') + '<path stroke="var(--line)" d="' + empty + '"/></svg>';
      const center = div(disc, 'vc-center');
      const total = div(center, 'vc-total');
      div(center, 'vc-name', name);
      const reach = div(center, 'vc-reach');
      return {disc, total, reach};
    });
    const options = div(p, 'vc-controls');
    const switches = [0, 1].map(i => {
      const wrap = node(options, 'label', 'vc-switch');
      const cb = node(wrap, 'input');
      cb.type = 'checkbox';
      cb.checked = true;
      cb.onchange = update;
      node(wrap, 'span', '', shows[i][0]);
      return cb;
    });
    const status = live(p);
    function update() {
      const scores = rings.map(({disc, total, reach}, k) => {
        let score = totals[k], breadth = songs[names[k]][1].length;
        switches.forEach((cb, i) => {
          disc.querySelector('[data-show="' + i + '"]').classList.toggle('vc-off', !cb.checked);
          if (!cb.checked) { score -= counts[k][i]; breadth--; }
        });
        total.textContent = score;
        reach.textContent = t(breadth + ' shows', breadth + ' 档节目');
        return score;
      });
      status.textContent = lead(scores[0] - scores[1]);
      status.dataset.side = +(scores[0] < scores[1]);
    }
    update();
  }

  function pairs(p) {
    const diff = shows.map((_, i) => counts[0][i] - counts[1][i]);
    const gap = (i, j) => totals[0] - totals[1] - diff[i] - diff[j];
    const bins = new Map();
    for (let i = 0; i < shows.length; i++) {
      for (let j = i + 1; j < shows.length; j++) {
        const g = gap(i, j);
        if (!bins.has(g)) bins.set(g, {i, j, n: 0});
        bins.get(g).n++;
      }
    }
    const values = Array.from(bins.keys()).sort((a, b) => a - b);
    const shortcuts = [-6, 0, 1, 29];
    const preset = tabs(p, [t('Reversal', '反超'), t('Tie', '平手'), t('By one', '只差一次'),
      t('Unchanged', '差距不变')], i => example(shortcuts[i]));
    const plot = div(p, 'vc-plot');
    const columns = div(plot, 'vc-columns');
    const selectors = div(p, 'vc-selectors');
    const left = pick(selectors, t('First show to remove', '去掉第一档节目'), i => choose(i, +right.value));
    node(selectors, 'span', '', '+');
    const right = pick(selectors, t('Second show to remove', '去掉第二档节目'), j => choose(+left.value, j));
    const status = live(p);
    function example(v) {
      const bin = bins.get(v);
      choose(bin.i, bin.j);
    }
    function choose(i, j) {
      left.value = i;
      right.value = j;
      for (const o of left.options) o.disabled = +o.value === j;
      for (const o of right.options) o.disabled = +o.value === i;
      const g = gap(i, j), n = bins.get(g).n;
      const scores = totals.map((v, k) => v - counts[k][i] - counts[k][j]);
      preset(shortcuts.indexOf(g));
      for (const [value, bin] of bins) {
        bin.button.setAttribute('aria-pressed', String(g === value));
        bin.button.tabIndex = g === value ? 0 : -1;
      }
      status.replaceChildren();
      names.forEach((name, k) => node(status, 'span', 'vc-' + k, name + ' ' + scores[k]));
      node(status, 'span', '', t('Gap ' + sign(g) + ' · ' + number(n) + (n === 1 ? ' pair' : ' pairs'),
        '相差 ' + sign(g) + ' 次 · ' + number(n) + ' 组'));
    }
    const lo = values[0], hi = values[values.length - 1], span = hi - lo + 1;
    const y = n => (0.35 + Math.log10(n)) / 5.35 * 100 + '%';
    for (const n of [1, 10, 100, 1000, 10000, 100000]) {
      const tick = div(columns, 'vc-grid', n >= 10000 ? t(n / 1000 + 'k', n / 10000 + '万') : number(n));
      tick.style.bottom = y(n);
    }
    for (const g of values) {
      const bin = bins.get(g);
      const b = bin.button = button(columns, 'vc-bin', '', () => example(g));
      const desc = t('Gap ' + sign(g) + ', ' + number(bin.n) + (bin.n === 1 ? ' pair' : ' pairs'),
        '相差 ' + sign(g) + ' 次，' + number(bin.n) + ' 组');
      b.title = desc;
      label(b, desc);
      b.style.left = (g - lo) / span * 100 + '%';
      b.style.width = 100 / span + '%';
      b.style.color = g > 0 ? 'var(--two)' : g < 0 ? 'var(--one)' : 'var(--soft)';
      node(b, 'span', 'vc-stick').style.height = y(bin.n);
      if (g === 29) node(b, 'span', 'vc-peak', number(bin.n)).style.bottom = y(bin.n);
      if ([lo, 0, 10, 20, 29, hi].includes(g)) node(b, 'span', 'vc-x', sign(g));
      b.onkeydown = e => {
        if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        const v = values[values.indexOf(g) + (e.key === 'ArrowLeft' ? -1 : 1)];
        if (v != null) { example(v); bins.get(v).button.focus(); }
      };
    }
    const axis = div(plot, 'vc-axis');
    node(axis, 'span', 'vc-1', t('← Moon leads', '← 月亮代表我的心领先'));
    node(axis, 'span', 'vc-0', t('Ying Shan Hong leads →', '映山红领先 →'));
    example(shortcuts[0]);
  }

  // Bisect along the longer axis, keeping shows whole at each cut.
  function partition(items, x, y, w, h, place) {
    if (items.length === 1) return place(items[0][0], x, y, w, h);
    const total = sum(items.map(s => s[1]));
    let i = 1, n = items[0][1];
    while (i < items.length - 1 && Math.abs(total / 2 - n - items[i][1]) < Math.abs(total / 2 - n)) {
      n += items[i++][1];
    }
    const a = items.slice(0, i), b = items.slice(i), fraction = n / total;
    if (w > h) {
      partition(a, x, y, w * fraction, h, place);
      partition(b, x + w * fraction, y, w * (1 - fraction), h, place);
    } else {
      partition(a, x, y, w, h * fraction, place);
      partition(b, x, y + h * fraction, w, h * (1 - fraction), place);
    }
  }
  function map(p) {
    let mode = 0;
    tabs(p, [t('Song entries', '按曲目条数'), t('Shows', '按节目档数')], i => {
      mode = i;
      draw(plot.clientWidth);
    });
    const shares = div(p, 'vc-shares');
    const plot = div(p, 'vc-tree');
    // The adjacent native select is the keyboard equivalent, including tiny cells.
    plot.setAttribute('aria-hidden', 'true');
    const footer = div(p, 'vc-map-readout');
    const select = pick(footer, t('Inspect a show', '选择节目'), highlight);
    const status = live(footer);
    const cells = shows.map(([name, n, cctv], i) => {
      const cell = div(plot, 'vc-cell' + (cctv ? ' vc-tv' : ''));
      cell.title = name + ' · ' + number(n);
      cell.onclick = () => highlight(i);
      return cell;
    });
    function highlight(i) {
      select.value = i;
      cells.forEach((c, j) => c.classList.toggle('vc-active', i === j));
      status.replaceChildren();
      node(status, 'span', '', number(shows[i][1]) + t(' entries', ' 条记录'));
      names.forEach((name, k) => node(status, 'span', '', name + ' ' + counts[k][i]));
    }
    function draw(width) {
      const sets = [[], []], sizes = [0, 0];
      shows.forEach(([, entries, tv], i) => {
        const weight = mode ? 1 : entries;
        sets[1 - tv].push([i, weight]);
        sizes[1 - tv] += weight;
      });
      const height = plot.clientHeight;
      const split = sizes[0] / sum(sizes);
      const place = (i, x, y, w, h) => {
        const [name, n] = shows[i];
        const cell = cells[i];
        const fit = w >= name.length * 13 + 8 && h >= 23;
        const intensity = mode ? 0.65 : Math.pow(n / shows[0][1], 0.38);
        Object.assign(cell.style, {left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px'});
        cell.style.setProperty('--density', 0.18 + 0.82 * intensity);
        cell.style.color = intensity >= 0.65 ? '#fff' : 'var(--ink)';
        cell.textContent = fit ? name : '';
        if (fit && !mode && h > 48 && w > 50) node(cell, 'span', '', number(n));
      };
      const pct = k => (100 * sizes[k] / sum(sizes)).toFixed(1) + '%';
      shares.replaceChildren();
      node(shares, 'span', 'vc-1', t('CCTV', '央视') + '  ' + pct(0));
      node(shares, 'span', '', t('Other shows', '其他节目') + '  ' + pct(1));
      partition(sets[0], 0, 0, width * split, height, place);
      partition(sets[1], width * split, 0, width * (1 - split), height, place);
    }
    responsive(plot, draw);
    highlight(0);
  }

  function titleCheck(p) {
    const fields = ['cover', 'self', 'unknown'];
    const labels = [t('Likely covers', '推定翻唱'), t('Reference artist', '参考歌手参与'), t('Unresolved', '版本待核')];
    tabs(p, [t('Count titles', '只看歌名'), t('Check the credits', '核对版本')], check);
    const grid = div(p, 'vc-samples');
    const samples = ['我爱你中国', A, '父亲', '海阔天空'].map(title => {
      const values = fields.map(f => titles[title][f] || 0);
      const sample = div(grid, 'vc-sample');
      div(sample, 'vc-song', title);
      const dots = div(sample, 'vc-dots');
      dots.setAttribute('aria-hidden', 'true');
      values.forEach((n, i) => {
        for (let j = 0; j < n; j++) node(dots, 'i', 'vc-type-' + i);
      });
      const details = div(sample, 'vc-breakdown');
      details.setAttribute('aria-live', 'polite');
      return {values, details};
    });
    function check(on) {
      grid.classList.toggle('vc-checked', !!on);
      samples.forEach(({values, details}) => {
        details.replaceChildren();
        if (!on) {
          node(details, 'span', '', t('Title matches', '同名记录'));
          node(details, 'b', '', sum(values));
        } else {
          labels.forEach((text, k) => {
            const row = div(details, 'vc-type-' + k);
            node(row, 'span', '', text);
            node(row, 'b', '', values[k]);
          });
        }
      });
    }
    check(0);
  }

  async function openCredits(panel, title, active) {
    panel.textContent = t('Loading credits…', '正在读取演唱记录…');
    try {
      if (!credits) credits = load('sources', 'chart');
      const {urls, credits: rows} = await credits;
      if (!panel.isConnected) return;
      const byShow = new Map();
      rows[title].forEach(row => {
        const i = row[0];
        if (!byShow.has(i)) byShow.set(i, []);
        byShow.get(i).push(row);
      });
      panel.replaceChildren();
      const n = sum(active.map(([i]) => sum(byShow.get(i).map(row => row[5]))));
      div(panel, 'vc-note', t('Reference artist or version', '参考歌手或版本') + ' · ' + songs[title][0] +
        '　' + t('Version named directly in ' + n + ' of ' + sum(active.map(e => e[1])) + ' entries. The rest rely on inference or additional sources.',
          n + ' 条原表有版本署名，其余依靠推定或补证。'));
      const list = div(panel, 'vc-list');
      list.tabIndex = 0;
      for (const [i, total] of active) {
        div(list, 'vc-show', shows[i][0] + ' · ' + total);
        for (const [, season, episode, performer, url, direct] of byShow.get(i)) {
          const link = node(list, 'a', 'vc-source');
          link.href = urls[url];
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          node(link, 'span', '', performer || t('Unlisted', '未列署名'));
          const year = episode.startsWith(season + '-') ? '' : season;
          node(link, 'small', '', [year, episode, direct ? t('Version listed', '版本署名') : '']
            .filter(Boolean).join(' · '));
        }
      }
    } catch (e) {
      credits = null;
      panel.replaceChildren();
      button(panel, 'q-btn', t('Retry loading credits', '重新加载明细'), () => openCredits(panel, title, active));
    }
  }
  function chart(p) {
    let lens = 0, page = 0;
    const size = 10;
    const controls = div(p, 'vc-filter');
    tabs(controls, [t('All covers', '翻唱次数'), t('One per show', '每档只算一次'),
      t('Outside CCTV', '去掉央视')], i => { lens = i; page = 0; render(); });
    const search = node(controls, 'input', 'vc-search');
    search.type = 'search';
    search.placeholder = t('Title or reference artist', '歌名或参考歌手');
    label(search, search.placeholder);
    search.oninput = () => { page = 0; render(); };
    const heading = div(p, 'vc-row vc-head');
    const rows = div(p, 'vc-rows');
    const nav = div(p, 'vc-pagination');
    const turn = step => {
      page += step;
      render();
      heading.scrollIntoView({block: 'start'});
    };
    const prev = button(nav, 'q-btn', t('← Back', '← 上页'), () => turn(-1));
    const status = live(nav);
    const next = button(nav, 'q-btn', t('Next →', '下页 →'), () => turn(1));
    const aliases = new Map([
      [A, 'Ying Shan Hong Azaleas Deng Yuhua'], [B, 'The Moon Represents My Heart Teresa Teng Chen Fenlan'],
      ['至少还有你', 'At Least I Still Have You Sandy Lam']
    ]);
    const normalise = text => text.toLowerCase().replace(/[\s·，。、,《》]/g, '');
    function render() {
      const query = normalise(search.value);
      const hits = charts[lens].filter(([, title]) => normalise(title + songs[title][0] + (aliases.get(title) || '')).includes(query));
      heading.replaceChildren();
      ['#', t('Song / reference', '歌曲 / 参考版本'), t('One bar per show', '每条代表一档节目'),
        t('Covers', '次数'), t('Shows', '档数')].forEach((text, i) => node(heading, 'span',
          i === 3 + (lens === 1 ? 1 : 0) ? 'vc-focus' : '', text));
      rows.replaceChildren();
      const start = size * page, end = Math.min(hits.length, start + size);
      hits.slice(start, end).forEach(([rank, title], pos) => {
        const [artist, entries] = songs[title];
        const active = lens === 2 ? entries.filter(([i]) => !shows[i][2]) : entries;
        const total = sum(active.map(([, n]) => n));
        const row = button(rows, 'vc-row vc-result', '', () => {
          panel.hidden = !panel.hidden;
          row.setAttribute('aria-expanded', String(!panel.hidden));
          if (!panel.hidden && !panel.hasChildNodes()) openCredits(panel, title, active);
        });
        const panel = div(rows, 'vc-panel');
        panel.hidden = true;
        panel.id = 'vc-credit-' + pos;
        row.setAttribute('aria-expanded', 'false');
        row.setAttribute('aria-controls', panel.id);
        label(row, t('Rank ' + rank + ', ' + title + ', ' + artist + ', ' + total + ' covers across ' +
          active.length + ' shows. View credits.', '第' + rank + '名，' + title + '，参考版本' + artist +
          '，' + total + '次，' + active.length + '档，查看明细'));
        node(row, 'span', 'vc-rank', rank);
        const song = node(row, 'span', 'vc-song', title);
        node(song, 'small', '', artist);
        const bars = node(row, 'span', 'vc-bars');
        bars.setAttribute('aria-hidden', 'true');
        active.forEach(([i, n]) => {
          const bar = node(bars, 'i');
          bar.style.height = Math.min(100, n / 30 * 100) + '%';
          bar.title = shows[i][0] + ' · ' + n;
        });
        node(row, 'span', lens === 1 ? '' : 'vc-focus', total);
        node(row, 'span', lens === 1 ? 'vc-focus' : '', active.length);
        node(row, 'span', 'vc-plus');
      });
      prev.disabled = !start;
      next.disabled = end >= hits.length;
      status.textContent = hits.length ? (start + 1) + '–' + end + ' / ' + hits.length :
        t('No matches', '没有匹配的歌曲');
    }
    render();
  }

  const data = load('charts', 'duet').then(d => {
    ({shows, songs, charts, titles} = d);
    counts = names.map(name => {
      const v = shows.map(() => 0);
      for (const [i, n] of songs[name][1]) v[i] = n;
      return v;
    });
    totals = counts.map(sum);
    const collator = new Intl.Collator('zh-Hans');
    ordered = shows.map((_, i) => i).sort((i, j) => collator.compare(shows[i][0], shows[j][0]));
  });
  for (const [id, draw] of Object.entries({duet, pairs, map, titles: titleCheck, chart})) {
    const fig = figure(id);
    let drawn;
    const init = () => drawn || (drawn = data.then(() => {
      draw(fig.querySelector('div'));
      fig.classList.add('ready');
    }).catch(e => {
      console.error(e);
      if (window.figureFailed) window.figureFailed(fig);
      else fig.querySelector('div').textContent = t('Could not load this figure.', '图表加载失败。');
    }));
    // A phrase in the text can press one of the figure's tabs.
    document.querySelectorAll('a.act[href="#vc-' + id + '"]').forEach(link => {
      link.addEventListener('click', e => {
        if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
        init().then(() => fig.querySelectorAll('.q-tabs button')[+link.dataset.tab]?.click());
      });
    });
    if (window.whenNear) window.whenNear(fig, init);
    else init();
  }
})();
