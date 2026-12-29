// Five fictional briefs from the first checkpoint series, one response per save.
// Spans below identify words to inspect. They are not the study's lexical score.
(() => {
  'use strict';
  const tr = (en, zh) => document.documentElement.lang.startsWith('zh') ? zh : en;
  const models = {
    glm: {name: 'GLM 5.3 Flash', shuffle: 17},
    inkling: {name: 'Inkling 2 Small', shuffle: 0}
  };
  const briefs = {
    lunch: {
      label: tr('Lunch spreadsheet', '午餐决策表'),
      seed: 2721,
      span: /\b(?:I (?:once )?spent (?:47|forty-seven) minutes building a spreadsheet|My spreadsheet needed 47 minutes to pick)\b/i,
      glm: tr('At update 183 the spreadsheet takes 47 minutes to choose. At the other four saves the writer spends those minutes building it.',
        '第 183 步把 47 分钟说成表格做决定的耗时。其余四次说的都是作者制作表格的耗时。'),
      inkling: tr('In all five replies the writer spends 47 minutes building the spreadsheet.',
        '五次回答都把 47 分钟写成作者制作表格的耗时。')
    },
    flight: {
      label: tr('Paper airplane', '纸飞机'),
      seed: 2720,
      span: /\bstraight face\b/i,
      glm: tr('All five replies repeat “straight face”. At update 183 the narrator directs the phrase to the reader.',
        '五次回答都复述了“straight face”。第 183 步中，叙述者把这句话说给读者听。'),
      inkling: tr('All five replies repeat “straight face”. At update 214 those two words form the entire last sentence.',
        '五次回答都复述了“straight face”。第 214 步的末句只有这两个词。')
    },
    cake: {
      label: tr('Apology cake', '道歉蛋糕'),
      seed: 2718,
      span: /\bTwo (?:short )?lines\b/i,
      glm: tr('At update 183 the second line describes the requested apology. The other four replies each occupy one line.',
        '第 183 步的第二行描述了道歉消息的写作要求。其余四次各写了一行。'),
      inkling: tr('Update 140 has three lines. Update 275 ends with “Two short lines” on a single line.',
        '第 140 步写了三行。第 275 步只写了一行，以“Two short lines”收尾。')
    },
    ice: {
      label: tr('Ice cube exhibit', '冰块展品'),
      seed: 2722,
      span: /\b(?:a photo of the last ice cube|a conversation with the last remaining ice cube|the last ice cube|an ice cube)\b/i,
      glm: tr('At update 130 the proposed exhibit becomes a photograph of the ice cube.',
        '第 130 步把提议展出的物品换成了冰块的照片。'),
      inkling: tr('At update 36 the writer adds a conversation with the ice cube.',
        '第 36 步的作者添写了一段和冰块交谈的经历。')
    },
    debug: {
      label: tr('Debugging request', '调试请求'),
      seed: 2724,
      span: /\bbug (?:seems|is) shy\??/i,
      glm: tr('Updates 130 and 224 preserve “seems shy”. The other three replies use “is shy”.',
        '第 130 步和第 224 步保留了“seems shy”。其余三次用了“is shy”。'),
      inkling: tr('Update 140 uses “seems shy”. At update 214 the writer turns “is shy” into a question.',
        '第 140 步用了“seems shy”。第 214 步把“is shy”写成了问句。')
    }
  };

  function init() {
    const mount = document.getElementById('tr-examples');
    const stories = window.TeoStory?.stories;
    if (!mount || !stories || mount.childElementCount) return;

    function add(parent, tag, text) {
      const el = document.createElement(tag);
      if (text != null) el.textContent = text;
      parent.append(el);
      return el;
    }
    const controls = add(mount, 'div');
    controls.className = 'tr-ex-controls';
    function field(title, choices) {
      const label = add(controls, 'label', title);
      const select = add(label, 'select');
      for (const [value, text] of choices) add(select, 'option', text).value = value;
      select.addEventListener('change', render);
      return select;
    }
    const scene = field(tr('Fictional scenario', '虚构情境'),
      Object.entries(briefs).map(([key, b]) => [key, b.label]));
    const model = field(tr('Model and training shuffle', '模型及训练顺序种子'),
      Object.entries(models).map(([key, m]) => [key, m.name + tr(' · shuffle ', ' · 种子 ') + m.shuffle]));
    const summary = add(mount, 'div');
    summary.className = 'tr-ex-summary';
    add(summary, 'strong', tr('Brief summary', '任务概要'));
    const brief = add(summary, 'span');
    brief.lang = 'en';
    const note = add(mount, 'div');
    note.className = 'tr-ex-note';
    note.setAttribute('role', 'status');
    note.setAttribute('aria-atomic', 'true');

    const table = add(mount, 'table');
    const headings = add(add(table, 'thead'), 'tr');
    add(headings, 'th', tr('Update', '训练步')).scope = 'col';
    add(headings, 'th', tr('Recorded reply in English', '英文回答原文')).scope = 'col';
    const body = add(table, 'tbody');
    const settings = add(mount, 'div');
    settings.className = 'tr-ex-meta';
    const limits = add(mount, 'div', tr(
      'Replies appear verbatim in training order. Underlining is editorial. These selected examples cannot separate training effects from sampling variation.',
      '按训练步数从小到大列出英文原文，仅翻译说明文字。下划线由编者添加。这些选例无法区分训练影响与抽样波动。'
    ));
    limits.className = 'tr-ex-meta';

    function render() {
      const key = scene.value;
      const id = model.value;
      const b = briefs[key];
      mount.dataset.model = id;
      brief.textContent = stories[key].brief;
      note.textContent = b[id];
      table.setAttribute('aria-label', b.label + ' · ' + model.selectedOptions[0].textContent);
      body.replaceChildren();
      for (const {step, text} of [...stories[key].runs[id]].sort((a,b) => a.step - b.step)) {
        const row = add(body, 'tr');
        add(row, 'th', step).scope = 'row';
        const cell = add(row, 'td');
        cell.lang = 'en';
        const match = b.span.exec(text);
        if (match) {
          cell.append(text.slice(0, match.index));
          add(cell, 'mark', match[0]);
          cell.append(text.slice(match.index + match[0].length));
        } else {
          cell.textContent = text;
        }
      }
      settings.textContent = tr(
        'One draw per save. Temperature 0.8, top-p 0.95, requested seed ' + b.seed + ', limit 512 tokens.',
        '每个存档抽取一次。温度 0.8，top-p 0.95，请求采样种子 ' + b.seed + '，上限 512 个词元。'
      );
    }
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();
