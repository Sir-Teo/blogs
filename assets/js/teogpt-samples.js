// The initial examples are in the article so the comparisons also work offline.
(() => {
  'use strict';
  const target = document.getElementById('drafts');
  if (!target) return;
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (en, cn) => zh ? cn : en;
  const models = { inkling: 'Inkling 2 Small', glm: 'GLM 5.3 Flash' };
  const num = i => String(i).padStart(2, '0');
  function el(tag, cls, ...content) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    node.append(...content);
    return node;
  }
  const div = (cls, ...children) => el('div', cls, ...children);
  const label = (...children) => div('ts-label', ...children);
  function pick(name, entries) {
    const select = el('select');
    select.setAttribute('aria-label', name);
    for (const [key, text] of entries) select.add(new Option(text, key));
    return select;
  }
  const query = new URLSearchParams(location.search);
  function permalink(id, values) {
    const link = el('a', 'ts-link', t('Link to this example', '本例链接'));
    link.href = '?' + new URLSearchParams(values) + '#' + id;
    return link;
  }
  function panel(id) {
    return document.querySelector('#' + id + ' .ts-panel');
  }
  function pager(rows, initial, title, render) {
    const choice = pick(t('Example', '选择样本'), rows.map((r, i) => [i, num(i + 1) + '  ·  ' + title(r)]));
    const status = el('span', 'ts-status');
    status.setAttribute('aria-live', 'polite');
    const select = index => {
      choice.selectedIndex = (index + rows.length) % rows.length;
      status.textContent = `${choice.selectedIndex + 1} / ${rows.length}`;
      render(rows[choice.selectedIndex]);
    };
    const arrow = (step, name) => {
      const btn = el('button', '', step < 0 ? '←' : '→');
      btn.type = 'button';
      btn.setAttribute('aria-label', name);
      btn.addEventListener('click', () => select(choice.selectedIndex + step));
      return btn;
    };
    choice.addEventListener('change', () => select(choice.selectedIndex));
    select(Math.max(0, rows.indexOf(initial)));
    return div('ts-pager', choice, arrow(-1, t('Previous example','上一个样本')), status,
      arrow(1, t('Next example','下一个样本')));
  }
  function details(row, more = '') {
    const note = el('details', 'ts-details',
      el('summary', '', t('System prompt', '系统提示词') + (more ? t(' & sampling details', '与采样参数') : '')),
      div('ts-system', row.system));
    if (more) note.append(div('ts-system', more));
    return note;
  }
  function half(header, body, lang) {
    const text = div('ts-text', body);
    text.lang = lang;
    return div('ts-half', label(header), text);
  }

  // One longest common subsequence for display, preserving case and whitespace.
  // This is separate from the normalized overlap measure in section 4.
  function diff(a, b) {
    const split = s => s.match(/[\u3400-\u9fff]|[a-zA-Z]+(?:['’][a-zA-Z]+)*|\d+|\s+|./gu) || [];
    const x = split(a), y = split(b);
    const score = Array.from({length: x.length + 1}, () => new Uint16Array(y.length + 1));
    for (let i = 1; i <= x.length; i++) {
      for (let j = 1; j <= y.length; j++) {
        score[i][j] = x[i-1] === y[j-1] ? score[i-1][j-1] + 1 :
          Math.max(score[i-1][j], score[i][j-1]);
      }
    }
    const same = [new Set(), new Set()];
    for (let i = x.length, j = y.length; i && j;) {
      if (x[i-1] === y[j-1]) {
        same[0].add(--i);
        same[1].add(--j);
      } else if (score[i-1][j] >= score[i][j-1]) i--;
      else j--;
    }
    return [x, y].map((tokens, k) => {
      const content = document.createDocumentFragment();
      tokens.forEach((word, i) => content.append(same[k].has(i) || !word.trim() ? word : el('mark', '', word)));
      return content;
    });
  }

  function drafts({drafts: rows, steps}) {
    const model = pick(t('Model', '选择模型'), Object.entries(models));
    const requested = rows[Number(query.get('draft')) - 1];
    if (requested && query.get('model') === 'glm') model.value = 'glm';
    const toggle = el('input');
    toggle.type = 'checkbox';
    const controls = div('ts-options', model,
      el('label', 'ts-toggle', toggle, t('Highlight changes', '标出差异')));
    const prompt = div('ts-brief'), pair = div('ts-pair'), foot = div('ts-foot');
    let row, first = 0, last = 4;
    if (requested) {
      const [a, b] = (query.get('steps') || '').split('-').map(n => steps[model.value].indexOf(Number(n)));
      if (a >= 0 && b > a) { first = a; last = b; }
      toggle.checked = query.get('diff') === '1';
    }
    const selectors = [0, 1].map(k => {
      const select = pick(k ? t('Later checkpoint', '较晚的检查点') : t('Earlier checkpoint', '较早的检查点'), []);
      select.addEventListener('change', () => {
        if (k) last = Number(select.value);
        else first = Number(select.value);
        draw();
        select.focus({ preventScroll: true });
      });
      return select;
    });
    const update = n => t('Update ' + n, '第 ' + n + ' 步');
    function draw() {
      const key = model.value;
      const replies = row.replies[key];
      const texts = toggle.checked ? diff(replies[first], replies[last]) : [replies[first], replies[last]];
      const positions = [first, last];
      const panels = selectors.map((select, k) => {
        select.replaceChildren();
        steps[key].forEach((step, i) => {
          if (k ? i > first : i < last) select.add(new Option(update(step), i));
        });
        select.value = positions[k];
        const head = div('ts-when', k ? t('Later', '后期') : t('Earlier', '早期'), select);
        return half(head, texts[k], row.lang);
      });
      pair.replaceChildren(...panels);
      const warning = row.key === 'wifi' && key === 'inkling' ?
        t(' · Update 80 contains profanity', ' · 第 80 步的回复含粗口') : '';
      prompt.replaceChildren(half(t('Same prompt', '同一提示词') + warning, row.prompt, row.lang));
      const seed = key === 'glm' ? 17 : 0;
      const meta = t(`Training shuffle ${seed}. Requested seed ${row.seed}, temperature ${row.temperature}, top-p ${row.top_p}, limit 512 tokens. One verbatim reply per checkpoint. The 430 replies cover 41 distinct prompts in 43 settings. I chose six open-ended prompts with complete replies, one greedy request per structured situation and seven additional variants. One pair cannot establish a trend.`,
        `训练洗牌种子 ${seed}。请求的采样种子为 ${row.seed}，温度 ${row.temperature}，top-p ${row.top_p}，最多 512 个 token。每个检查点展示一条原始回复。430 条回复涵盖 41 个不同提示词、43 组设置。我选了六个回复完整的开放式提示词，另从 30 个结构化场景中各选一个贪心解码请求，再加七个采样或格式变体。单次对照只能说明可能出现的变化。`);
      const comment = observation(row.key, key, first, last);
      const url = permalink('drafts', { draft: rows.indexOf(row) + 1, model: key,
        steps: positions.map(i => steps[key][i]).join('-'), ...(toggle.checked ? { diff: 1 } : {}) });
      foot.replaceChildren(...(comment ? [div('ts-note', comment)] : []), div('ts-meta', details(row, meta), url));
    }
    model.addEventListener('change', draw);
    toggle.addEventListener('change', draw);
    const selection = pager(rows, requested || rows[zh ? 4 : 1], r => r.title + (r.genre === 'open' ? '' :
      ` · ${r.decoder} / ${r.format}`), r => { row = r; draw(); });
    panel('drafts').replaceChildren(div('ts-toolbar', selection, controls), prompt, pair, foot);
  }

  function observation(id, model, first, last) {
    if (first || last !== 4) return '';
    if (id === 'ice' && model === 'inkling') return t(
      'The first draft gives me a conversation with the ice cube. By update 275 that encounter is gone, and the unknown artist and one-minute loan are both still there.',
      '第一版让我和冰块聊起了天。第 275 步时，对话消失了，作者佚名和出借一分钟这两点都保留了下来。');
    if (id === 'cake' && model === 'inkling') return t(
      'I asked for two short lines. The later draft ends with those three words, all on the same line.',
      '我让模型写两行短句。后一版在末尾写了“Two short lines”，全文却只有一行。');
    if (id === 'flight') return model === 'inkling' ?
      t('I meant “keep a straight face” as a direction about tone. Both drafts put it in the story. The later one also gives me two lines of dialogue I never supplied.',
        '我说“板着脸”是想让语气一本正经。两版都把它写进了情节，后一版还替我编了两句台词。') :
      t('In the later draft, an airplane that flew 11 cm becomes “a very accurate paper airplane.” I never said where I was aiming.',
        '后一版说这架飞了 11 厘米的纸飞机“非常准”。我可没说过要瞄准哪里。');
    if (id === 'wifi' && model === 'inkling') return t(
      'The later reply ends with “一句话” (“one sentence”). That was the length instruction.',
      '我写“一句话”，是为了限制长度。后一版把这三个字也发给了朋友。');
    if (id === 'en-request-2' && model === 'inkling') return t(
      'The later draft copies the ban on “broken” into the answer. That is how the forbidden word gets in.',
      '后一版照抄了禁止使用 “broken” 的要求，恰好把这个禁用词写进了答案。');
    return '';
  }

  function scores(row) {
    const table = el('table', 'ts-scores');
    const cap = el('caption', '', t('Prediction loss in bits per byte · lower is better', '预测损失 · 每字节比特数越低越好'));
    table.append(cap);
    const head = table.createTHead().insertRow();
    const headers = [t('Model', '模型'), t('Before', '微调前'), t('After', '微调后'), t('Change', '变化')];
    headers.forEach((text, i) => {
      const th = el('th', '', text);
      th.scope = 'col';
      if (i === 1 || i === 2) th.append(el('span', '', i === 1 ? t('Step 0','第 0 步') : t('Step 709', '第 709 步')));
      head.append(th);
    });
    const body = table.createTBody();
    const peak = Math.max(...Object.values(row.scores).flat());
    for (const key of ['glm','inkling']) {
      const tr = body.insertRow();
      const name = el('th', '', models[key]);
      name.scope = 'row';
      tr.append(name);
      const [a, b] = row.scores[key];
      for (const score of [a,b]) {
        const td = tr.insertCell();
        const bar = div('ts-bar');
        bar.style.width = (score / peak * 100) + '%';
        td.append(score.toFixed(4), bar);
      }
      const change = tr.insertCell();
      change.className = b > a ? 'ts-worse' : 'ts-better';
      change.textContent = (b > a ? '+' : '−') + Math.abs(b - a).toFixed(4);
    }
    return table;
  }

  function references(data, train) {
    const id = train ? 'training-examples' : 'before-after';
    const rows = train ? data.training : data.validation;
    const groups = [
      ['en', t('English paragraphs', '英文段落'), rows.filter(r => r.lang === 'en')],
      ['zh', t('Chinese paragraphs', '中文段落'), rows.filter(r => r.lang === 'zh')]
    ];
    if (!train) {
      for (const [task, name] of [['captions',t('Captions','图注')], ['labels',t('Labels','界面标签')], ['translate',t('Translations','翻译')]]) {
        groups.push([task, name, data.other.filter(r => r.task === task)]);
      }
      groups.push(['worse', t('Where loss rose','损失上升的样本'),
        rows.concat(data.other).filter(r => Object.values(r.scores).some(([a, b]) => b > a))]);
    }
    const filter = pick(t('Example category','样本类型'), groups.map(([task, name, set]) => [task, `${name} (${set.length})`]));
    const all = train ? rows : rows.concat(data.other);
    const param = train ? 'train' : 'validation';
    let requested = all[Number(query.get(param)) - 1];
    const selected = groups.find(([, , set]) => set.includes(requested));
    filter.value = selected ? selected[0] : (zh ? 'zh' : 'en');
    const toolbar = div('ts-toolbar'), results = div('ts-results');
    const address = new URL(target.dataset.source, location.href);
    const link = el('a', 'ts-source');
    const show = row => {
      const slug = row.slug;
      const page = (row.lang === 'zh' ? 'zh/' : '') + slug.slice(0, 10).replaceAll('-', '/') + '/' + slug.slice(11) + '.html';
      link.href = new URL('../../../' + page, address).href;
      link.textContent = row.title;
      link.lang = row.lang;
      const first = half(train ? t('Training prompt', '训练提示词') : t('Prompt', '提示词'), row.prompt,
        row.task === 'paragraph' ? row.lang : 'en');
      const second = half(train ? t('My training target', '训练目标原文') : t('My reference answer', '我的参考答案'), row.target, row.lang);
      const source = div('ts-origin', t('Source article · ', '原文 · '), link);
      const pair = div('ts-pair', first, second);
      const url = permalink(id, { [param]: all.indexOf(row) + 1 });
      const meta = div('ts-meta', details(row), url, source);
      const reading = [];
      if (!train) {
        reading.push(scores(row));
        if (row.task === 'paragraph') {
          const group = rows.filter(r => r.lang === row.lang);
          const gain = r => Object.values(r.scores).reduce((sum, [a, b]) => sum + (a - b) / 2, 0);
          const rank = 1 + group.filter(r => gain(r) > gain(row)).length;
          const language = row.lang === 'zh' ? t('Chinese', '中文') : t('English', '英文');
          reading.push(div('ts-note', t(
            'Averaging the two models’ reductions in loss puts this passage at ' + rank + ' of ' + group.length + ' ' + language + ' paragraphs, largest reduction first.',
            '按两个模型损失降幅的平均值从大到小排列，这段文字在 ' + group.length + ' 段' + language + '原文中排第 ' + rank + '。')));
        }
      }
      results.replaceChildren(pair, ...reading, meta);
    };
    function refresh() {
      const set = groups[filter.selectedIndex][2];
      const initial = train ? (filter.value === 'zh' ? rows[1] : rows[20]) : (filter.value === 'zh' ? rows[1] : rows[92]);
      const title = row => row.target.replace(/\s+/g,' ').slice(0, 62) + (row.target.length > 62 ? '…' : '');
      const nav = pager(set, requested || initial, title, show);
      requested = null;
      if (toolbar.children.length) toolbar.lastChild.replaceWith(nav);
      else toolbar.append(filter, nav);
    }
    filter.addEventListener('change', refresh);
    refresh();
    panel(id).replaceChildren(toolbar, results);
  }

  fetch(target.dataset.source).then(response => {
    if (!response.ok) throw Error('Examples unavailable');
    return response.json();
  }).then(data => {
    drafts(data);
    references(data, false);
    references(data, true);
  }).catch(error => {
    console.warn('Unable to display the full sample collection', error);
    // Leave the article's static comparisons in place if the data cannot load.
    target.append(el('a', 'ts-source', t('Download all examples', '下载全部样本')));
    target.lastChild.href = target.dataset.source;
  });
})();
