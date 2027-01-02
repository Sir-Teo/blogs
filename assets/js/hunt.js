// Each stop has a matching empty span in the article, invisible outside the hunt.
(() => {
  'use strict';

  const home = document.querySelector('.home-head');
  const post = document.querySelector('.post-heading');
  if (!home && !post) return;

  const stops = [
    {
      id: 'fries',
      clue: 'Where would you go for a burger and fries?',
      hint: 'Look for McDonald’s.'
    },
    {
      id: 'chess',
      clue: 'Which game has kings, queens and knights?',
      hint: 'Look for chess.'
    },
    {
      id: 'camera',
      clue: 'Which library holds pictures instead of books?',
      hint: 'Look for Apple Photos.'
    }
  ];

  const key = 'teo.star-hunt.v2';
  const indexURL = document.querySelector('[data-blog-home]').href;
  const star = '<path d="M12 1 Q13.5 10.5 23 12 Q13.5 13.5 12 23 Q10.5 13.5 1 12 Q10.5 10.5 12 1Z"/>';
  const points = [[36,85], [127,26], [222,71]];

  function chart(count) {
    const lines = points.map(p => p.join(','));
    return `<svg class="hunt-chart" viewBox="0 0 264 120" aria-hidden="true">
      <g fill="currentColor" opacity=".46">
        <circle cx="48" cy="88" r="1.4"/><circle cx="165" cy="20" r="1.5"/>
        <circle cx="212" cy="107" r="1"/><circle cx="96" cy="38" r="1"/>
        <circle cx="149" cy="93" r="1.2"/><circle cx="249" cy="71" r="1.4"/>
        <circle cx="69" cy="14" r="1"/><circle cx="13" cy="104" r="1"/>
        <path d="M57 31h8m-4-4v8m120 3h6m-3-3v6m48 38h8m-4-4v8" stroke="currentColor"/>
      </g>
      <polyline points="${lines.join(' ')}" fill="none" stroke="currentColor" stroke-dasharray="3 4"/>
      ${count > 1 ? `<polyline points="${lines.slice(0,count).join(' ')}" fill="none" stroke="currentColor" stroke-width="1.6"/>` : ''}
      ${points.map(([x,y],i) => `<g transform="translate(${x} ${y})">
        ${i === count ? '<circle r="16" fill="none" stroke="currentColor" opacity=".45"/>' : ''}
        <g class="${i < count ? 'hunt-gold' : 'hunt-empty'}">
          <svg x="-11" y="-11" width="22" height="22" viewBox="0 0 24 24">${star}</svg>
        </g></g>`).join('')}
    </svg>`;
  }

  // Session storage also works when persistent storage is disabled.
  function availableStorage() {
    for (const name of ['localStorage', 'sessionStorage']) {
      try {
        const store = window[name];
        store.setItem(key + '.test', '1');
        store.removeItem(key + '.test');
        return store;
      } catch {}
    }
  }
  const store = availableStorage();
  if (!store) return;

  const panel = document.createElement('aside');
  panel.className = 'hunt-panel';
  panel.setAttribute('aria-label', 'Scavenger hunt');
  const toggle = document.createElement('button');
  toggle.className = 'hunt-toggle';
  if (home) home.prepend(toggle);

  function read() {
    const state = store.getItem(key) || '';
    const count = Number(state.slice(1));
    if (!Number.isInteger(count) || count < 0 || count > stops.length) return { count: 0, active: false };
    return { count, active: state.startsWith('+') };
  }

  function save(count, active) {
    store.setItem(key, (active ? '+' : '-') + count);
    render();
  }

  function render() {
    const { count, active } = read();
    const stop = stops[count];
    document.querySelector('.hunt-dialog')?.remove();
    panel.remove();
    document.querySelector('.hunt-star')?.remove();
    if (home) {
      const label = !stop ? 'Hunt complete' : count && !active ? 'Resume hunt' : 'Scavenger hunt';
      toggle.innerHTML = `${chart(count)}${label}`;
      toggle.setAttribute('aria-expanded', String(active));
      toggle.onclick = () => save(count, !active);
    }
    if (!active || (post && !stop)) return;

    const marker = post && document.querySelector(`[data-hunt="${stop.id}"]`);
    const helpText = home ? 'Open the matching post and tap the gold star.'
      : marker ? 'That’s it! Tap the gold star in the first paragraph.'
      : 'Try another post.';
    (home || post).after(panel);
    panel.classList.toggle('hunt-finished', !stop);
    panel.innerHTML = `<div>
      <div class="hunt-label">${stop ? `Clue ${count+1} of ${stops.length}` : 'Hunt complete'}</div>
      <p>${stop ? stop.clue : 'You found all three stars!'}</p>
      ${stop ? `<div class="hunt-help">${helpText}</div>` : ''}
      <div class="hunt-actions">
        ${!stop ? '<button class="hunt-replay">Play again</button>' : ''}
        ${stop && !marker ? '<button class="hunt-hint" aria-expanded="false">Hint</button>' : ''}
        ${post ? `<a href="${indexURL}">← All posts</a>` : ''}
        <button class="hunt-pause">${stop ? 'Pause hunt' : 'Close'}</button>
      </div>
    </div>${chart(count)}`;
    panel.querySelector('.hunt-pause').onclick = () => {
      save(count, false);
      if (home) toggle.focus();
    };
    if (!stop) {
      panel.querySelector('.hunt-replay').onclick = () => save(0, true);
      return;
    }
    if (!marker) {
      const hint = panel.querySelector('.hunt-hint');
      hint.onclick = () => {
        const show = hint.getAttribute('aria-expanded') === 'false';
        hint.setAttribute('aria-expanded', String(show));
        hint.textContent = show ? 'Hide hint' : 'Hint';
        panel.querySelector('.hunt-help').textContent = show ? stop.hint : helpText;
      };
      return;
    }

    const button = document.createElement('button');
    button.className = 'hunt-star hunt-gold';
    button.setAttribute('aria-label', `Collect star ${count+1} of ${stops.length}`);
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${star}</svg>`;
    marker.append(button);
    button.onclick = () => {
      save(count+1, true);
      celebrate(count+1, marker);
    };
  }

  function celebrate(count, marker) {
    const next = stops[count];
    const dialog = document.createElement('dialog');
    dialog.className = 'hunt-dialog';
    dialog.setAttribute('aria-labelledby', 'hunt-result');
    dialog.innerHTML = `${chart(count)}
      <div class="hunt-label" id="hunt-result">${next ? `${count} of ${stops.length} stars found` : 'Hunt complete'}</div>
      <p>${next ? next.clue : 'You found all three stars!'}</p>
      <div class="hunt-actions">
        <a href="${indexURL}">${next ? 'Find the next star' : 'Back to Writing'} →</a>
        <button>Keep reading</button>
      </div>`;
    document.body.append(dialog);
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.onclose = () => {
      dialog.remove();
      marker.tabIndex = -1;
      marker.focus({preventScroll: true});
    };
    dialog.showModal();
  }

  render();
  window.addEventListener('pageshow', event => { if (event.persisted) render(); });
  window.addEventListener('storage', event => { if (event.key === key || !event.key) render(); });
})();
