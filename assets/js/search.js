// Show the field once search is ready. Load article text on the first query.
// Terms match the start of a word, and the best matches come first.
(function () {
  'use strict';

  var drawer = document.getElementById('search-drawer');
  var form = drawer ? drawer.querySelector('.post-search') : null;
  if (!drawer || !form) return;

  var input = form.querySelector('input');
  var clear = form.querySelector('.search-clear');
  var closeBtn = form.querySelector('.search-close');
  var filters = drawer.querySelector('.post-filters');
  var filterButtons = filters ? Array.prototype.slice.call(filters.querySelectorAll('button[data-series]')) : [];
  var filterLabels = new Map(filterButtons.map(function (btn) {
    return [btn.dataset.series, btn.title];
  }));
  var activeSeries = 'all';
  var status = document.getElementById('search-status');
  var empty = drawer.querySelector('.search-empty');
  var emptyText = empty.querySelector('span');
  var showAll = empty.querySelector('button');
  var indexRequest = null;
  var indexLoaded = false;
  var indexFailed = false;

  function normalize(text) {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').toLowerCase();
  }

  function keywords(query) {
    return normalize(query).split(/[^\p{L}\p{N}+#]+/u).filter(Boolean);
  }

  // Chinese and Japanese text has no spaces, so there a term can match anywhere.
  var unspaced = /[\u3040-\u30ff\u3400-\u9fff]/;

  function findTerm(text, term, from) {
    var position = text.indexOf(term, from);
    while (position > 0) {
      var before = text.slice(Math.max(0, position - 2), position);
      if (unspaced.test(term[0]) || unspaced.test(before.slice(-1)) || !/[\p{L}\p{N}]$/u.test(before)) break;
      position = text.indexOf(term, position + 1);
    }
    return position;
  }

  function score(post, term) {
    var position = findTerm(post.titleText, term, 0);
    if (position !== -1) {
      while (position !== -1) {
        if (!/^[\p{L}\p{N}]/u.test(post.titleText.slice(position + term.length))) return 5;
        position = findTerm(post.titleText, term, position + 1);
      }
      return 4;
    }
    if (findTerm(post.about, term, 0) !== -1) return 2;
    return findTerm(post.text, term, 0) !== -1 ? 1 : 0;
  }

  function highlight(element, text, terms) {
    if (!terms.length) {
      element.textContent = text;
      return;
    }
    var folded = '';
    var starts = [];
    var ends = [];
    var offset = 0;
    Array.from(text).forEach(function (character) {
      var normalized = normalize(character);
      for (var i = 0; i < normalized.length; i++) {
        starts.push(offset);
        ends.push(offset + character.length);
      }
      if (!normalized && ends.length) ends[ends.length - 1] = offset + character.length;
      folded += normalized;
      offset += character.length;
    });

    var ranges = [];
    terms.forEach(function (term) {
      var position = findTerm(folded, term, 0);
      while (position !== -1) {
        ranges.push([starts[position], ends[position + term.length - 1]]);
        position = findTerm(folded, term, position + term.length);
      }
    });
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [];
    ranges.forEach(function (range) {
      var previous = merged[merged.length - 1];
      if (previous && range[0] <= previous[1]) previous[1] = Math.max(previous[1], range[1]);
      else merged.push(range);
    });

    var fragment = document.createDocumentFragment();
    var cursor = 0;
    merged.forEach(function (range) {
      fragment.appendChild(document.createTextNode(text.slice(cursor, range[0])));
      var mark = document.createElement('mark');
      mark.textContent = text.slice(range[0], range[1]);
      fragment.appendChild(mark);
      cursor = range[1];
    });
    fragment.appendChild(document.createTextNode(text.slice(cursor)));
    element.replaceChildren(fragment);
  }

  function snippet(post, terms) {
    var bodyTerms = terms.filter(function (term) { return findTerm(post.visible, term, 0) === -1; });
    if (!bodyTerms.length || !post.content) return post.excerpt;
    var folded = normalize(post.content);
    var positions = bodyTerms.map(function (term) { return findTerm(folded, term, 0); })
      .filter(function (position) { return position !== -1; });
    if (!positions.length) return post.excerpt;
    var start = Math.max(0, Math.min.apply(null, positions) - 60);
    if (start > 0) {
      var nextSpace = post.content.indexOf(' ', start);
      if (nextSpace !== -1 && nextSpace - start < 25) start = nextSpace + 1;
    }
    var end = Math.min(post.content.length, start + 220);
    if (end < post.content.length) {
      var lastSpace = post.content.lastIndexOf(' ', end);
      if (lastSpace > start + 160) end = lastSpace;
    }
    return (start ? '…' : '') + post.content.slice(start, end) + (end < post.content.length ? '…' : '');
  }

  var decoder = document.createElement('textarea');
  function decode(text) {
    decoder.innerHTML = text;
    return decoder.value;
  }

  var list = document.getElementById('posts');
  var posts = Array.prototype.map.call(list.children, function (item, index) {
    var titleElement = item.querySelector('.post-index-title');
    var summaryElement = item.querySelector('.post-index-summary');
    var excerptElement = item.querySelector('.post-index-excerpt');
    var title = titleElement.textContent;
    var excerpt = excerptElement ? (excerptElement.dataset.excerpt || excerptElement.textContent || '') : '';
    if (!excerptElement) {
      excerptElement = document.createElement('p');
      excerptElement.className = 'post-index-excerpt';
      excerptElement.hidden = true;
      item.querySelector('.post-index-body').appendChild(excerptElement);
    }
    var visible = normalize(title + ' ' + excerpt);
    return {
      item: item,
      index: index,
      series: item.dataset.series || 'standalone',
      url: item.querySelector('.post-index-link').getAttribute('href'),
      title: title,
      titleText: normalize(title),
      titleElement: titleElement,
      summaryElement: summaryElement,
      summary: summaryElement ? summaryElement.textContent : '',
      about: summaryElement ? normalize(summaryElement.textContent) : '',
      excerpt: excerpt,
      excerptElement: excerptElement,
      visible: visible,
      content: '',
      text: visible
    };
  });

  function setSeries(series) {
    activeSeries = filterLabels.has(series) ? series : 'all';
    filterButtons.forEach(function (btn) {
      var pressed = btn.dataset.series === activeSeries;
      btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
      if (pressed) {
        // The row scrolls sideways on phones.
        var row = filters.getBoundingClientRect();
        var box = btn.getBoundingClientRect();
        if (box.left < row.left || box.right > row.right) filters.scrollLeft += box.left - row.left - 40;
      }
    });
  }

  function openDrawer(focusInput) {
    drawer.classList.add('is-open');
    if (focusInput) input.focus();
  }

  function closeDrawer() {
    input.value = '';
    setSeries('all');
    search(true);
    drawer.classList.remove('is-open');
    if (drawer.contains(document.activeElement)) document.activeElement.blur();
    if (window.location.hash === '#post-search') {
      var url = new URL(window.location.href);
      url.hash = '';
      window.history.replaceState(null, '', url);
    }
  }

  function render() {
    var query = input.value.trim();
    var terms = keywords(query);
    var count = 0;
    var elsewhere = 0;

    posts.forEach(function (post) {
      var scores = terms.map(function (term) { return score(post, term); });
      var textMatches = scores.every(Boolean);
      var matches = textMatches && (activeSeries === 'all' || post.series === activeSeries);
      post.score = scores.reduce(function (sum, value) { return sum + value; }, 0);
      if (textMatches && !matches) elsewhere++;
      post.item.hidden = !matches;
      if (matches) {
        count++;
        highlight(post.titleElement, post.title, terms);
        if (post.summaryElement) {
          highlight(post.summaryElement, post.summary, terms);
          post.summaryElement.hidden = terms.length > 0 && !post.summaryElement.querySelector('mark');
        }
        if (terms.length) {
          var text = snippet(post, terms);
          post.excerptElement.hidden = !text;
          highlight(post.excerptElement, text, terms);
        } else {
          post.excerptElement.hidden = true;
          post.excerptElement.textContent = '';
        }
      }
    });

    var ordered = posts.slice();
    if (terms.length) ordered.sort(function (a, b) { return b.score - a.score || a.index - b.index; });
    ordered.forEach(function (post, i) {
      if (list.children[i] !== post.item) list.insertBefore(post.item, list.children[i]);
    });

    clear.hidden = !input.value;
    empty.hidden = !terms.length || count > 0 || !!indexRequest;
    emptyText.hidden = elsewhere > 0;
    showAll.hidden = !elsewhere;
    showAll.textContent = elsewhere === 1 ? 'Show 1 match in all posts' : 'Show ' + elsewhere + ' matches in all posts';
    var label = filterLabels.get(activeSeries) || '';
    if (!terms.length && activeSeries === 'all') {
      status.textContent = '';
    } else if (indexRequest) {
      status.textContent = 'Searching…';
    } else if (!terms.length) {
      status.textContent = activeSeries === 'standalone'
        ? count + (count === 1 ? ' post' : ' posts') + ' outside any series.'
        : count + (count === 1 ? ' post' : ' posts') + ' in “' + label + '”.';
    } else {
      status.textContent = count + (count === 1 ? ' post' : ' posts') + ' found for “' + query + '”'
        + (activeSeries !== 'all' ? (activeSeries === 'standalone' ? ' outside any series' : ' in “' + label + '”') : '') + '.';
      if (indexFailed) status.textContent += ' Article text is unavailable; searching titles and opening paragraphs.';
    }
  }

  function loadIndex() {
    if (indexLoaded || indexRequest || !input.value.trim()) return;
    indexFailed = false;
    indexRequest = fetch(form.dataset.indexUrl)
      .then(function (response) {
        if (!response.ok) throw new Error('Search index unavailable');
        return response.json();
      })
      .then(function (entries) {
        var content = new Map(entries.map(function (entry) { return [entry.url, entry]; }));
        posts.forEach(function (post) {
          var entry = content.get(post.url);
          post.content = entry ? decode(entry.content) : '';
          if (entry) post.about += ' ' + normalize(entry.keywords || '');
          post.text = post.visible + ' ' + normalize(post.content);
        });
        indexLoaded = true;
        indexRequest = null;
        render();
      })
      .catch(function () {
        indexRequest = null;
        indexFailed = true;
        render();
      });
  }

  function search(updateURL) {
    if (updateURL) {
      var url = new URL(window.location.href);
      if (input.value.trim()) url.searchParams.set('q', input.value.trim());
      else url.searchParams.delete('q');
      if (activeSeries !== 'all') url.searchParams.set('series', activeSeries);
      else url.searchParams.delete('series');
      window.history.replaceState(null, '', url);
    }
    loadIndex();
    render();
  }

  document.addEventListener('keydown', function (event) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === '/' && !event.target.isContentEditable && !/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) {
      event.preventDefault();
      openDrawer(true);
    } else if (event.key === 'Escape' && drawer.classList.contains('is-open')) {
      event.preventDefault();
      if (input.value) {
        input.value = '';
        search(true);
        input.focus();
      } else {
        closeDrawer();
      }
    }
  });

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = btn.dataset.series;
      setSeries(next === activeSeries && next !== 'all' ? 'all' : next);
      search(true);
    });
  });

  showAll.addEventListener('click', function () {
    setSeries('all');
    search(true);
    input.focus();
  });

  drawer.hidden = false;
  input.addEventListener('focus', function () { openDrawer(false); });
  input.addEventListener('input', function () { search(true); });
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    search(true);
  });
  clear.addEventListener('click', function () {
    input.value = '';
    search(true);
    input.focus();
  });
  if (closeBtn) {
    closeBtn.addEventListener('click', closeDrawer);
  }
  // The Search link in the header only changes the hash when this page is open.
  window.addEventListener('hashchange', function () {
    if (window.location.hash === '#post-search') openDrawer(true);
  });
  window.addEventListener('popstate', function () {
    var params = new URL(window.location.href).searchParams;
    var q = params.get('q') || '';
    var s = params.get('series') || 'all';
    input.value = q;
    setSeries(s);
    if (q || s !== 'all') openDrawer(false);
    search(false);
  });

  var initialParams = new URL(window.location.href).searchParams;
  var initQ = initialParams.get('q') || '';
  var initSeries = initialParams.get('series') || 'all';
  var wantsHash = window.location.hash === '#post-search';
  input.value = initQ;
  setSeries(initSeries);
  if (initQ || initSeries !== 'all' || wantsHash) {
    openDrawer(wantsHash);
    search(false);
  }
})();
