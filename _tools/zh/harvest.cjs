// Lists the English text a Chinese page still shows.
// It opens the page, uses the figures (scroll, press, choose, hover, type) and prints every text without a translation.
//   node _tools/zh/harvest.cjs 2026/11/25/reading-my-own-mcdonalds-export [--shots DIR] [--quick] [--only "#figure-id"]
// assets/js/zh/* comes from the working tree, so changed words need no new Jekyll build. SITE overrides the server.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const args = process.argv.slice(2), slug = args[0].replace(/\.html$/, ''), opt = n => { const i = args.indexOf(n); return i < 0 ? '' : args[i + 1] || true; };
const SITE = process.env.SITE || 'http://localhost:4100/blogs', ROOT = path.join(__dirname, '../..');
(async () => {
  const browser = await chromium.launch(), all = new Map(), errors = new Set();
  for (const [name, viewport, touch] of [['desktop', { width: 1360, height: 900 }], ['phone', { width: 375, height: 812 }, true]]) {
    const page = await browser.newPage({ viewport, hasTouch: !!touch, isMobile: !!touch });
    page.on('pageerror', e => errors.add(e.message));
    page.on('dialog', d => d.dismiss().catch(() => {}));
    await page.route(/assets\/(js|css)\/zh[/.]/, r => { const f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/blogs/, '')); fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ body: '', contentType: 'text/javascript' }); });
    await page.goto(`${SITE}/zh/${slug}.html`, { waitUntil: 'load' });
    const here = page.url();
    const figs = opt('--only') || '.post-content figure, .post-content [data-src], .post-content section, .post-content aside';
    const grab = async () => { for (const s of await page.evaluate(() => [...(window.zhMissing || [])]).catch(() => [])) if (!all.has(s)) all.set(s, name); };
    const height = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < height; y += viewport.height * .7) { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(250); }
    await page.waitForTimeout(1200); await grab();
    if (opt('--shots')) { fs.mkdirSync(opt('--shots'), { recursive: true }); let k = 0; for (const f of await page.locator('.post-content > figure, .post-content > section, .post-content > div').all()) { if (await f.isVisible()) await f.screenshot({ path: path.join(opt('--shots'), `${name}-${String(++k).padStart(2, '0')}.png`) }).catch(() => {}); } await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(opt('--shots'), `${name}-top.png`) }); }
    if (!opt('--quick')) {
      const until = Date.now() + (touch ? 60e3 : 150e3);
      const boxes = await page.locator(figs).all();
      for (const box of boxes) {
        if (Date.now() > until) break;
        await box.scrollIntoViewIfNeeded({ timeout: 800 }).catch(() => {});
        for (const s of await box.locator('select').all()) { const n = await s.locator('option').count().catch(() => 0); for (let i = 0; i < Math.min(n, 14); i++) { await s.selectOption({ index: i }, { timeout: 500 }).catch(() => {}); await page.waitForTimeout(60); } await s.selectOption({ index: 0 }, { timeout: 500 }).catch(() => {}); }
        for (const r of await box.locator('input[type=range]').all()) for (const t of [.1, .5, .95]) { await r.evaluate((e, t) => { e.value = +e.min + (e.max - e.min) * t; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, t).catch(() => {}); await page.waitForTimeout(60); }
        const b = await box.boundingBox().catch(() => null);
        if (b && !touch) for (let i = 1; i < 7; i++) for (let j = 1; j < 6; j++) { await page.mouse.move(b.x + b.width * i / 7, Math.min(890, Math.max(1, b.y + Math.min(b.height, 900) * j / 6))).catch(() => {}); await page.waitForTimeout(12); }
        const seen = new Set();
        for (let round = 0; round < 3; round++) for (const btn of await box.locator('button, summary, [role=button], [role=tab], [role=option]').all()) {
          if (Date.now() > until || seen.size > 90) break;
          const id = await btn.evaluate(e => (e.closest('[id]') || {}).id + '|' + (e.dataset.id || '') + '|' + e.textContent.slice(0, 50) + (e.getAttribute('aria-label') || ''), null, { timeout: 300 }).catch(() => null);
          if (!id || seen.has(id)) continue; seen.add(id);
          await btn.click({ timeout: 350 }).catch(() => {}); await page.waitForTimeout(90);
          if (page.url().split('#')[0] !== here.split('#')[0]) await page.goto(here);
        }
        await page.keyboard.press('Escape').catch(() => {}); await grab();
      }
    }
    await grab(); await page.close();
  }
  await browser.close();
  for (const [s, w] of [...all].sort((a, b) => a[0].localeCompare(b[0]))) console.log(JSON.stringify(s) + (w === 'phone' ? '   (phone only)' : ''));
  console.log(`${all.size} texts without a translation`); if (errors.size) console.log('PAGE ERRORS', [...errors]);
})();
