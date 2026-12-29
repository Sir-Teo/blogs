// Each round pairs two saved replies to the same fictional brief.
// Only the display order changes. Choices stay in this closure.
(() => {
  'use strict';
  const mount = document.querySelector('#tg-duel .tg-mount');
  const stories = window.TeoStory?.stories;
  if (!mount || !stories || mount.dataset.duelReady) return;
  const zh = document.documentElement.lang.startsWith('zh');
  const tr = (en, cn) => zh ? cn : en;
  const model = { inkling: 'Inkling 2 Small', glm: 'GLM 5.3 Flash' };
  const names = {
    flight: tr('Paper airplane', '纸飞机'),
    cake: tr('Apology cake', '道歉蛋糕'),
    ice: tr('Museum loan', '博物馆借展'),
    debug: tr('A shy bug', '害羞的程序错误')
  };
  const briefs = {
    flight: '一本正经地为一篇谈抱负的随笔开个头。纸飞机飞了 11 厘米，手里的卷尺掉下去，飞得更远。',
    cake: '用两行短消息向朋友道歉。蛋糕店在道歉蛋糕上拼错了“Sorry”，你把证据吃了。',
    ice: '给策展人写封简短、诚恳的邮件，提议借展派对上最后一块冰。它撑到了晚上 11 点 58 分，作者不详，借期约一分钟。',
    debug: '请人给个调试脚本的办法。每次运行都会出错，一共享屏幕就没事了。记得提一句，这个 bug 好像有点害羞。'
  };
  const scenes = Object.keys(names);
  const rounds = [3, 0, 4, 1, 2].flatMap(index => scenes.map(key => ({ key, index })));
  if (rounds.some(({key, index}) => Object.keys(model).some(id =>
    !stories[key]?.runs?.[id]?.[index]?.text))) return;
  mount.dataset.duelReady = 'true';

  // Four miniature drawings. The blue and orange lines trace the two
  // objects in each story, independently of which writer appears on A.
  const drawings = {
    flight: `
      <path class="d-fine" stroke-dasharray="3 5" d="M15 44C45 47 52 16 34 18C12 20 26 64 79 42"/>
      <g class="d-blue">
        <path fill="white" d="M70 31L201 10L136 69L113 48L96 61L97 43Z"/>
        <path fill="var(--one-wash)" d="M97 43L201 10L113 48L96 61Z"/>
        <path d="M96 61L105 41L201 10"/>
        <path fill="var(--one)" d="M96 61L105 41L113 48Z"/>
      </g>
      <g class="d-orange">
        <path d="M46 83H210V99H45" fill="white"/>
        <path d="M210 80v21h4M53 84v7m26-7v7m26-7v7m26-7v7m26-7v7m26-7v7"/>
        <path class="d-ticks" d="M59 84v3m7-3v4m7-4v3m12-3v3m7-3v4m7-4v3m12-3v3m7-3v4m7-4v3m12-3v3m7-3v4m7-4v3m12-3v3m7-3v4m7-4v3m12-3v3m7-3v4m7-4v3"/>
        <path d="M16 91V77a20 20 0 0 1 39-5l4 20q1 7-6 7H24q-8 0-8-8Z" fill="var(--two-wash)"/>
        <circle cx="36" cy="78" r="13.5" fill="white"/>
        <path d="M27 78a9 9 0 1 1 8 9m-2-8a3 3 0 1 1 4 2"/>
      </g>`,
    cake: `
      <ellipse class="d-fine" cx="110" cy="82" rx="94" ry="19"/>
      <ellipse class="d-fine" cx="110" cy="82" rx="80" ry="13"/>
      <g class="d-blue">
        <path fill="white" d="M43 44v30c0 16 66 21 99 12V55M142 86l-26-13V46l47-3v27l-47 3"/>
        <path d="M43 62c0 14 62 20 99 12l-26-13 47-4M43 68c0 14 62 20 99 12l-26-13 47-4"/>
        <path fill="var(--one-wash)" d="M43 42c0-25 120-25 120 0l-47 4 26 10v8q-7 5-11-1q-4-4-10 2c-4 5-12 5-13-2q-3-7-10-1c-4 4-12 4-15-2q-3-6-10-2c-6 4-13 1-15-5q-4-5-8-3q-7 1-7-8Z"/>
        <path d="M43 42c2 12 61 20 99 14M72 40c-6-9 36-1 23 2s-4-9 7-6 7 7 2 4 9-11 22-5"/>
      </g>
      <g class="d-orange">
        <circle cx="90" cy="23" r="7" fill="var(--two-wash)"/>
        <path d="M90 22q-2-11 11-14M150 77l3 1m7-4 1-2m6 11 3-1m-15 5 1 1"/>
        <path transform="rotate(28 192 47)" d="M187 42v18q0 4 4 7v26q1 5 4 0V67q4-3 4-7V42m-8 0v17m4-17v17"/>
      </g>`,
    ice: `
      <path class="d-blue" d="M124 85c49-3 60-17 41-20-3-16-59-15-71-10-35-4-81 9-52 18-32 10-14 19 14 18 4 10 53 7 68-6Z" fill="var(--one-wash)"/>
      <g class="d-blue">
        <path fill="white" d="M54 35q-1-5 4-7l35-12q5-2 9 0l31 10q6 2 5 7l-4 32q0 6-6 8l-28 11q-5 2-11 0L62 74q-5-2-5-9Z"/>
        <path fill="var(--one-wash)" d="M95 45l43-15-4 35q0 6-6 8l-28 11-5 1Z"/>
        <path d="M54 31l41 14M66 46l1 13m4-11v5m40 15 10-14m-2 13 5-7"/>
        <ellipse cx="152" cy="91" rx="8" ry="2.3"/>
      </g>
      <g class="d-orange">
        <circle cx="180" cy="36" r="25"/>
        <path d="M180 11v4m21 21h4m-25 21v4m-25-25h4M180 36l-4-18m4 18-6-11"/>
        <circle cx="180" cy="36" r="1.7" fill="var(--two)"/>
      </g>`,
    debug: `
      <g class="d-blue">
        <rect x="19" y="13" width="150" height="79" rx="5" fill="white"/>
        <path d="M19 29h150M30 21h1m6 0h1m6 0h1M79 92l-3 10h36l-3-10M62 102h63"/>
        <path d="M51 46l-10 8 10 8m23-16 10 8-10 8M65 42l-8 24m38-19h37M95 56h19m-19 9h27M41 77h31" />
      </g>
      <g class="d-orange" transform="rotate(20 181 76)">
        <path d="M169 66l-9-1-3-9m9 19-11 2-5 6m19 1-7 7v8m29-32 10-2 3-9m-10 19 10 2 6 6m-19 1 7 7v8"/>
        <path d="M175 57q-5-14-12-12m22 12q5-14 13-12M170 67q0-24 20 0" fill="white"/>
        <ellipse cx="180" cy="77" rx="15" ry="17" fill="var(--two-wash)"/>
        <path d="M166 70h28m-14 0v24m-7-16h1m12 5h1m-14 3h1m12-10h1"/>
      </g>`
  };

  function add(parent, tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text != null) el.textContent = text;
    if (tag === 'button') el.type = 'button';
    parent.append(el);
    return el;
  }
  const head = add(mount, 'div', 'd-head');
  const info = add(head, 'div', 'd-info');
  const progress = add(info, 'div', 'q-label d-progress');
  const question = add(info, 'div', 'd-question', tr('Which draft would you keep?', '你会留下哪一稿？'));
  question.tabIndex = -1;
  question.setAttribute('role', 'heading');
  question.setAttribute('aria-level', '3');
  const brief = add(info, 'div', 'q-say');
  const art = add(head, 'div', 'd-art');
  art.setAttribute('aria-hidden', 'true');
  const choices = add(mount, 'div', 'd-choices');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', question.textContent);
  const bar = add(mount, 'div', 'q-bar d-footer');
  const note = add(bar, 'div', 'q-label d-note');
  const action = add(bar, 'button', 'q-btn');
  const live = add(mount, 'div', 'q-sr');
  live.setAttribute('role', 'status');

  let position = 0;
  let revealed = false;
  let sides;
  const votes = { inkling: 0, glm: 0 };
  const stepLabel = step => tr('Step ' + step, '第 ' + step + ' 步');
  const credit = id => model[id] + ' · ' + stepLabel(getDraft(id).step);
  function getDraft(id) {
    const { key, index } = rounds[position];
    return stories[key].runs[id][index];
  }

  function showRound() {
    revealed = false;
    const { key } = rounds[position];
    sides = Math.random() < .5 ? ['inkling', 'glm'] : ['glm', 'inkling'];
    progress.textContent = names[key] + '   ·   ' + (position + 1) + ' / ' + rounds.length;
    brief.textContent = zh ? briefs[key] : stories[key].brief;
    art.innerHTML = '<svg viewBox="0 0 226 111" fill="none" stroke-linejoin="round" stroke-linecap="round" focusable="false">' + drawings[key] + '</svg>';
    choices.replaceChildren();
    sides.forEach((id, i) => {
      const letter = 'AB'[i];
      const pick = add(choices, 'button', 'd-pick');
      const row = add(pick, 'span', 'd-row');
      add(row, 'span', 'd-letter', letter);
      add(row, 'span', 'd-source', tr('Keep ' + letter, '选 ' + letter));
      const quote = add(pick, 'span', 'd-copy', getDraft(id).text);
      quote.lang = 'en';
      pick.onclick = () => reveal(id);
    });
    note.textContent = tr('Choose a draft to reveal its model and step. Your picks stay on this page.', '选一稿，看看模型和训练步数。选择只在当前页面保留。');
    action.className = 'q-btn';
    action.textContent = tr('Just reveal', '只看出处');
    live.textContent = '';
  }
  function reveal(choice) {
    if (revealed) return;
    revealed = true;
    if (choice) votes[choice]++;
    sides.forEach((id, i) => {
      const el = choices.children[i];
      el.disabled = true;
      el.classList.add('d-' + id);
      el.querySelector('.d-source').textContent = credit(id);
      if (id === choice) {
        el.classList.add('d-kept');
        add(el.querySelector('.d-row'), 'span', 'd-mark', tr('✓ Kept', '✓ 已选'));
      }
    });
    const tally = votes.inkling + votes.glm;
    note.textContent = tally
      ? tr('Your picks', '你的选择') + '   ·   Inkling ' + votes.inkling + '   ·   GLM ' + votes.glm
      : tr('No draft selected.', '本轮未选。');
    live.textContent = sides.map((id, i) => 'AB'[i] + ' · ' + credit(id)).join('. ') + '. ' + note.textContent;
    action.className = 'q-go';
    action.textContent = position === rounds.length - 1 ? tr('Start over', '重新开始') : tr('Next pair →', '下一组 →');
    action.focus({preventScroll: true});
  }
  action.onclick = () => {
    if (!revealed) return reveal(null);
    position = (position + 1) % rounds.length;
    if (!position) votes.inkling = votes.glm = 0;
    showRound();
    question.focus({preventScroll: true});
    if (head.getBoundingClientRect().top < 0) head.scrollIntoView({block: 'start'});
    live.textContent = progress.textContent + '. ' + brief.textContent;
  };
  showRound();
})();
