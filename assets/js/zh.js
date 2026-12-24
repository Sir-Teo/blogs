// Chinese words for figures that were written in English.
//
// A Chinese page runs the same figure scripts as the English one. This file
// watches the page and swaps each English text for its Chinese one before the
// browser paints. The words live in assets/js/zh/<file>.js, which call
// zhWords({ 'English': '中文' }).
//
// How a key is written:
//   'Back to top'              plain text, with single spaces
//   'Part # of #'              # is any number, so write UTF-8 as 'UTF#' in a key that has another #. '第 #1 部分，共 #2 部分' puts them back by order; a plain # goes in turn
//   'All events in {a}'        {a} is any text, translated on its own: '{a}的全部事件'
//   'Press <1> to start'       <1> is the first child element of a text with markup: '按 <1> 开始'
// A script that breaks text into lines or draws it on a canvas can call
// window.zhT(text) first; canvas text is also looked up when it is drawn.
(function () {
  'use strict';
  var exact = new Map(), patterns = [], memo = new Map();
  var missing = window.zhMissing = new Set();
  var CJK = /[\u3400-\u9fff]/, WORD = /[A-Za-z]{2}/, NUM = /[+\u2212-]?\d(?:[\d,]*\d)?(?:\.\d+)?/g;
  var SKIP = 'script,style,code,pre,textarea,.katex,[data-no-zh],[contenteditable=true]';
  var ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'aria-valuetext', 'aria-roledescription', 'label', 'data-label', 'data-tip', 'data-title'];
  var MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  var M = '(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?';
  var month = function (m) { return MONTHS[m.slice(0, 3).toLowerCase()]; };
  var DATES = [
    [new RegExp('^' + M + ' (\\d{1,2}),? (\\d{4})$'), function (m) { return m[3] + '年' + month(m[1]) + '月' + +m[2] + '日'; }],
    [new RegExp('^(\\d{1,2}) ' + M + ' (\\d{4})$'), function (m) { return m[3] + '年' + month(m[2]) + '月' + +m[1] + '日'; }],
    [new RegExp('^' + M + ' (\\d{4})$'), function (m) { return m[2] + '年' + month(m[1]) + '月'; }],
    [new RegExp('^' + M + ' (\\d{1,2})$'), function (m) { return month(m[1]) + '月' + +m[2] + '日'; }],
    [new RegExp('^' + M + '$'), function (m) { return month(m[1]) + '月'; }]
  ];

  function tidy(s) { return s.replace(/\s+/g, ' ').trim(); }
  // Digits in <1> are places for elements, so they are neither masked nor counted.
  var NUM_OR_TAG = new RegExp('<\\d+>|' + NUM.source, 'g');
  function shape(s) { return s.replace(NUM_OR_TAG, function (m) { return m[0] === '<' ? m : '#'; }); }
  function numbers(s) { return (s.match(NUM_OR_TAG) || []).filter(function (m) { return m[0] !== '<'; }); }
  function fill(out, nums) {
    var turn = 0;
    return out.replace(/#(\d+)?/g, function (all, n) { var v = nums[n ? n - 1 : turn++]; return v === undefined ? all : v; });
  }

  window.zhWords = function (words) {
    Object.keys(words).forEach(function (key) {
      if (!/\{[a-z]\}/.test(key)) { exact.set(tidy(key), words[key]); return; }
      var names = [], fixed = key.replace(/\{[a-z]\}/g, '').length;
      var source = tidy(key).replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{([a-z])\}/g, function (_, n) { names.push(n); return '(.+?)'; })
        .replace(/#/g, '([+\\u2212-]?\\d(?:[\\d,]*\\d)?(?:\\.\\d+)?)');
      // Keep the order of numbers and names, so each group knows what it holds.
      var order = (tidy(key).match(/\{[a-z]\}|#/g) || []).map(function (x) { return x === '#' ? '#' : x[1]; });
      patterns.push({ re: new RegExp('^' + source + '$'), order: order, out: words[key], fixed: fixed, open: order.filter(function (x) { return x === '#'; }).length });
    });
    patterns.sort(function (a, b) { return b.fixed - a.fixed || a.open - b.open; });
    memo.clear();
    // A slow words file can arrive after the first sweep: look at every text again.
    if (ready) { shown = new WeakMap(); missing.clear(); sweep(document.body); }
  };

  function look(s) {
    if (exact.has(s)) return exact.get(s);
    var k = shape(s);
    if (k !== s && exact.has(k)) return fill(exact.get(k), numbers(s));
    for (var i = 0; i < DATES.length; i++) { var d = DATES[i][0].exec(s); if (d) return DATES[i][1](d); }
    for (i = 0; i < patterns.length; i++) {
      var m = patterns[i].re.exec(s);
      if (!m) continue;
      var nums = [], names = {};
      patterns[i].order.forEach(function (n, j) { if (n === '#') nums.push(m[j + 1]); else names[n] = find(m[j + 1]) || m[j + 1]; });
      return fill(patterns[i].out, nums).replace(/\{([a-z])\}/g, function (all, n) { return names[n] === undefined ? all : names[n]; });
    }
    return null;
  }

  // Returns the Chinese text, or null when there is none.
  function find(raw) {
    var s = tidy(raw);
    if (!s || !/[A-Za-z]/.test(s)) return null;
    if (memo.has(s)) return memo.get(s);
    var out = look(s);
    if (out === null && CJK.test(s) && s.indexOf(' · ') < 0) { memo.set(s, null); return null; }
    if (out === null) {
      // A label often carries its own marks: "Name:", "· Name", "Name →", "(Name)".
      var edge = /^([^A-Za-z0-9#<{]*)(.*?)([^A-Za-z0-9>})%]*)$/.exec(s);
      if (edge && edge[2] && edge[2] !== s) { var inner = look(edge[2]); if (inner !== null) out = edge[1] + inner + edge[3].replace(/^:/, '：'); }
    }
    if (out === null && s.indexOf(' · ') > 0) {
      var parts = s.split(' · '), done = parts.map(function (p) { return find(p); });
      if (done.some(Boolean)) out = parts.map(function (p, i) { return done[i] || p; }).join(' · ');
    }
    if (memo.size > 20000) memo.clear();
    memo.set(s, out);
    if (out === null && !CJK.test(s) && WORD.test(s.replace(/<\d+>/g, ''))) missing.add(shape(s));
    return out;
  }
  window.zhT = function (s) { if (typeof s !== 'string') return s; var out = find(s); return out === null ? s : out; };

  var shown = new WeakMap();
  function signature(el) {
    var out = '', n = 0;
    for (var c = el.firstChild; c; c = c.nextSibling) out += c.nodeType === 3 ? c.data : c.nodeType === 1 ? '<' + (++n) + '>' : '';
    return out;
  }

  function text(el) {
    var own = false, kids = 0;
    for (var c = el.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3 && /[A-Za-z]/.test(c.data)) own = true; else if (c.nodeType === 1) kids++; }
    if (!own) return;
    var sig = signature(el);
    if (shown.get(el) === sig) return;
    if (!kids) {
      var out = find(sig);
      if (out !== null) {
        var spots = [].filter.call(el.childNodes, function (n) { return n.nodeType === 3; });
        spots.forEach(function (n, i) { if (i) n.data = ''; else n.data = /^\s*/.exec(sig)[0] + out + /\s*$/.exec(sig)[0]; });
      }
      shown.set(el, signature(el));
      return;
    }
    var whole = tidy(sig), found = exact.has(whole) || exact.has(shape(whole)) || patterns.some(function (p) { return p.re.test(whole); }) ? look(whole) : null;
    if (found !== null) {
      var elements = [].slice.call(el.children);
      [].slice.call(el.childNodes).forEach(function (n) { if (n.nodeType === 3) n.remove(); });
      var pieces = found.split(/(<\d+>)/), order = pieces.filter(function (p) { return /^<\d+>$/.test(p); }).map(function (p) { return p.slice(1, -1) - 1; });
      var same = order.length === elements.length && order.every(function (v, i) { return v === i; });
      if (!same) order.forEach(function (i) { if (elements[i]) el.appendChild(elements[i]); });
      var at = 0;
      pieces.forEach(function (p) {
        if (/^<\d+>$/.test(p)) { at++; return; }
        if (p) el.insertBefore(document.createTextNode(p), elements[order[at]] || null);
      });
    } else {
      // No sentence for the whole: try each run of text, and note the whole as missing if one fails.
      var failed = false;
      [].slice.call(el.childNodes).forEach(function (n) {
        if (n.nodeType !== 3 || !/[A-Za-z]/.test(n.data)) return;
        var had = missing.size, one = find(n.data);
        if (one !== null) n.data = /^\s*/.exec(n.data)[0] + one + /\s*$/.exec(n.data)[0];
        else if (WORD.test(n.data) && !CJK.test(n.data)) { failed = true; if (missing.size > had) missing.delete(shape(tidy(n.data))); }
      });
      if (failed && !CJK.test(whole)) missing.add(shape(whole));
    }
    shown.set(el, signature(el));
  }

  function attrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (v && /[A-Za-z]/.test(v)) { var out = find(v); if (out !== null && out !== v) el.setAttribute(ATTRS[i], out); }
    }
  }

  function sweep(root) {
    if (root.nodeType !== 1 || root.closest(SKIP)) return;
    text(root); attrs(root);
    var walk = document.createTreeWalker(root, 1, { acceptNode: function (n) { return n.matches(SKIP) ? 2 : 1; } });
    while (walk.nextNode()) { text(walk.currentNode); attrs(walk.currentNode); }
  }

  var OPTIONS = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS };
  var watcher = new MutationObserver(function (list) {
    var whole = new Set(), own = new Set(), marks = new Set();
    list.forEach(function (r) {
      if (r.type === 'attributes') { marks.add(r.target); return; }
      var el = r.type === 'characterData' ? r.target.parentElement : r.target;
      if (el) own.add(el);
      r.addedNodes && r.addedNodes.forEach(function (n) { if (n.nodeType === 1) whole.add(n); });
    });
    whole.forEach(function (n) { if (n.isConnected) sweep(n); });
    own.forEach(function (n) { if (n.nodeType === 1 && n.isConnected && !n.closest(SKIP)) text(n); });
    marks.forEach(function (n) { if (n.isConnected && !n.closest(SKIP)) attrs(n); });
    watcher.takeRecords();
  });

  var pen = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (pen) ['fillText', 'strokeText', 'measureText'].forEach(function (name) {
    var plain = pen[name];
    pen[name] = function (s) { if (typeof s === 'string' && /[A-Za-z]/.test(s)) arguments[0] = window.zhT(s); return plain.apply(this, arguments); };
  });

  // Keep a full stop or comma on the same line as the short formula before it.
  function glue() {
    document.querySelectorAll('.post-content .katex').forEach(function (k) {
      if (k.closest('.katex-display')) return;
      var el = k;
      while (el.parentElement && !el.nextSibling && el.parentElement.matches('.math-inline,[data-tex],span:not([class])')) el = el.parentElement;
      var next = el.nextSibling, mark = next && next.nodeType === 3 && /^[，。；：、！？）”]+/.exec(next.data);
      if (!mark || el.getBoundingClientRect().width > 160) return;
      var hold = document.createElement('span');
      hold.className = 'zh-glue';
      el.before(hold);
      hold.append(el, mark[0]);
      next.data = next.data.slice(mark[0].length);
    });
  }

  // Deferred scripts run in order: this file, its words, then the figures.
  var ready = false;
  window.zhStart = function () { if (ready) return; ready = true; watcher.observe(document.body, OPTIONS); sweep(document.body); watcher.takeRecords(); if (window.katex) requestAnimationFrame(glue); };
  Promise.resolve().then(function () { setTimeout(window.zhStart); });
  document.addEventListener('DOMContentLoaded', window.zhStart);
})();
