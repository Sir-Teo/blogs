// Run against the locally served Jekyll post with Playwright available.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { stories, people, paths } = require('../../assets/data/teyvat.json');
const quests = require('../../assets/data/teyvat-quests.json');
const url = process.argv[2] || 'http://127.0.0.1:4000/blogs/2026/12/21/the-story-of-genshin-impact.html';

async function check(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', r => {
    if (r.url().includes('/teyvat') && !r.ok()) errors.push(r.url());
  });
  page.setDefaultTimeout(5000);
  await page.goto(url, { waitUntil:'domcontentloaded' });
  const find = selector => page.locator(selector);
  const click = selector => find(selector).click();
  const reset = () => click('[data-action=reset]');
  await page.waitForSelector('.ty-star');
  assert.equal(await find('.ty-star').count(), stories.length);
  await click('[data-view=cast]');
  assert.equal(await find('.ty-gallery button').count(), people.length);
  await find('.ty-lookup input').fill('Scaramouche');
  await click('.ty-gallery button');
  assert.match(await find('.ty-count').innerText(), /Wanderer/);
  await reset();

  for (const [i, thread] of paths.entries()) {
    await page.selectOption('.ty-thread', String(i));
    assert.equal(await find('.ty-track button').count(), thread.ids.length);
    await click('.ty-track button:last-child');
    assert(await find('.ty-nav [data-action=next]').isDisabled());
  }
  await page.selectOption('.ty-thread', '0');
  await click('.ty-note button');
  await click('[data-action=back]');
  assert.equal(await find('.ty-thread').inputValue(), '0');
  assert.equal(await find('.ty-title').innerText(), stories[0].title);

  await reset();
  for (const kind of ['Journey', 'Hangout']) {
    await click('[data-kind='+kind+']');
    const selection = stories.filter(s => s.kind === kind);
    assert.equal(await find('.ty-list button').count(), selection.length);
    for (const story of selection) {
      await click('.ty-list [data-open="'+story.ids[0]+'"]');
      assert.equal(await find('.ty-title').innerText(), story.title);
      if (story.routes) {
        assert.equal(await find('.ty-choices details').count(), story.routes.length);
        await click('.ty-choices details:last-of-type summary');
        assert(await find('.ty-choices details:last-of-type p').isVisible());
      } else {
        assert.equal(await find('.ty-note button').getAttribute('data-story'), story.related);
      }
    }
  }
  await reset();
  const focused = () => page.evaluate(() => document.activeElement.className || document.activeElement.dataset.open);
  const rows = find('.ty-list button');
  assert.equal(await find('.ty-list [tabindex="0"]').count(), 1);
  await rows.first().focus();
  await page.keyboard.press('ArrowDown');
  assert.equal(await focused(), await rows.nth(1).getAttribute('data-open'));
  await page.keyboard.press('Tab');
  assert.equal(await focused(), 'ty-link');
  await rows.nth(1).focus();
  await page.keyboard.press('End');
  assert.equal(await focused(), await rows.last().getAttribute('data-open'));
  assert.equal(await find('.ty-list [tabindex="0"]').count(), 1);
  await page.keyboard.press('Enter');
  assert.equal(await focused(), 'ty-page');
  assert.equal(await find('.ty-title').innerText(), await rows.last().locator('span').last().evaluate(el => el.firstChild.data));
  await reset();
  await click('[data-action=expand]');
  assert(await page.evaluate(() => [.5,.75,.97].every(y =>
    document.elementFromPoint(innerWidth/2,innerHeight*y).closest('.ty-expanded'))), 'Expanded atlas covered');
  await find('[data-star="1405"] circle').last().click();
  assert.equal(await find('.ty-title').innerText(), stories.find(s => s.ids[0] === '1405').title);
  await page.keyboard.press('Escape');
  assert.equal(await find('.ty-expanded').count(), 0);
  for (const link of await page.locator('a.act[href="#teyvat"]').all()) {
    await link.click();
    const top = await find('.ty-page').evaluate(el => {
      const text = el.querySelector('p').getBoundingClientRect();
      return text.top + 40 < innerHeight && text.top > 0;
    });
    assert(top, 'Story text out of view after a link in the prose');
  }

  await reset();
  await click('[data-kind=Index]');
  for (const [id, quest] of Object.entries(quests).filter(([, q]) => !q.slug)) {
    await find('.ty-controls input').fill(id);
    const link = find('.ty-page details:last-of-type a');
    assert.equal(await link.count(), quest.aza ? 1 : 0, 'Source link for quest '+id);
    if (quest.aza) assert.equal(await link.getAttribute('href'), 'https://genshin.aza.gg/quest/'+id+'?l=en');
  }
  await reset();
  await click('[data-kind=Index]');
  assert.equal(await find('.ty-list button').count(), Object.keys(quests).length);
  await find('.ty-controls input').fill('77702');
  assert(await find('.ty-page p').isVisible());
  await click('.ty-page [data-story]');
  assert.equal(await find('.ty-title').innerText(), stories.find(s => s.ids.includes('77702')).title);
  await click('[data-action=back]');
  assert.equal(await find('.ty-controls input').inputValue(), '77702');

  for (let i=0; i<7; i++) {
    await click('[data-gn="'+i+'"]');
    assert(await find('.gn-copy [data-jump]').isVisible());
  }
  await click('[data-back]');
  await find('#gn-slider').press('Home');
  for (const total of [1,2,3,3,5,6,6,6,6,7]) {
    assert.equal(await find('.gn-head strong').innerText(), total+' of 7 secured');
    await find('#gn-slider').press('ArrowRight');
  }
  await click('[data-jump]');
  assert.equal(await find('.ty-link').getAttribute('href'), '#teyvat-1707');
  await reset();
  for (const width of [1536, 1290, 1024, 820, 660, 590, 390, 320]) {
    await page.setViewportSize({ width, height: 880 });
    await click('[data-view=paths]');
    assert.equal(await find('.ty-gallery button').count(), paths.length);
    await click('.ty-gallery button:first-child');
    const overflow = await page.evaluate(() => [
      'body','.ty-atlas','.ty-reader','.ty-controls','.ty-gallery','.gn-board'
    ].filter(selector => {
      const el = document.querySelector(selector);
      return el.scrollWidth > el.clientWidth + 1;
    }));
    assert.deepEqual(overflow, [], 'Overflow at '+width+' in '+overflow.join(', '));
    await reset();
  }
  assert.deepEqual(errors, []);
  console.log('Verified the atlas, story connections, Hangout routes and Gnosis diagram.');
}

async function checkTouch(page) {
  page.setDefaultTimeout(5000);
  await page.goto(url, { waitUntil:'domcontentloaded' });
  const find = selector => page.locator(selector);
  const tap = selector => find(selector).tap();
  const expand = '[data-action=expand]';
  await tap(expand);
  await tap('[data-region="7"]');
  await tap('.ty-nav [data-action=next]');
  const link = await find('.ty-link').getAttribute('href');
  for (const [width, height] of [[320,568],[667,375],[844,390],[768,1024],[390,844]]) {
    await page.setViewportSize({ width, height });
    await find('.ty-book').evaluate(el => el.scrollIntoView({block:'start',behavior:'instant'}));
    await page.waitForFunction(() => {
      const row = document.querySelector('.ty-list [aria-current]');
      const rect = row.getBoundingClientRect();
      const list = row.parentNode.getBoundingClientRect();
      return rect.left >= list.left - 1 && rect.right <= list.right + 1 &&
        rect.top >= list.top - 1 && rect.bottom <= list.bottom + 1;
    });
    assert.equal(await find('.ty-link').getAttribute('href'), link);
    assert(await find(expand).evaluate(el => {
      const {x,y,width,height} = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(x+width/2,y+height/2));
    }), 'Close button obscured at '+width);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await tap('[data-view=cast]');
  await find('.ty-lookup input').fill('Tartaglia');
  await tap('.ty-gallery button');
  assert.match(await find('.ty-count').innerText(), /Tartaglia/);
  await tap(expand);
  assert.equal(await find('.ty-expanded').count(), 0);
  console.log('Verified touch navigation, rotation and expanded mode.');
}

(async () => {
  const browser = await chromium.launch({ executablePath:process.env.CHROME });
  try {
    await checkTouch(await browser.newPage({ viewport:{width:320,height:568}, hasTouch:true, isMobile:true }));
    await check(await browser.newPage({ viewport:{width:1400, height:960} }));
  }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
