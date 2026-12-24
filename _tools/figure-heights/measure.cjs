// Measures how tall every figure is once it is drawn, on a phone and on a desktop, so the page can hold that space open.
// node measure.cjs SITE_URL PART PARTS > part.json   then   node merge.cjs part*.json > ../../_data/figure_heights.json
const { chromium } = require('playwright'); const [site, k, n] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(), q = await b.newPage(), out = {}; await q.goto(site);
  const urls = (await q.$$eval('a.post-index-link', a => a.map(x => x.href))).filter((_, i) => i % n === +k);
  await Promise.all([390, 1280].map(async w => {
    for (const u of urls) {
      const p = await b.newPage({ viewport: { width: w, height: 844 }, isMobile: w < 500, hasTouch: w < 500 }); await p.goto(u);
      for (let y = 0, H = 1; y < H; y += 800) { H = await p.evaluate(y => { scrollTo(0, y); return document.body.scrollHeight; }, y); await p.waitForTimeout(110); } await p.waitForTimeout(400);
      const slug = u.split('/').pop().replace('.html', ''); out[slug] ??= {};
      for (const [id, h] of await p.$$eval('.post-content figure[id]', f => f.filter(x => !x.parentElement.closest('figure')).map(x => [x.id, Math.round(x.getBoundingClientRect().height)]))) (out[slug][id] ??= [0, 0])[w < 500 ? 0 : 1] = h;
      await p.close();
    }
  }));
  console.log(JSON.stringify(out)); await b.close();
})();
