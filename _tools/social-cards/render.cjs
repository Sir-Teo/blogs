#!/usr/bin/env node
/*
 * Renders 1200x630 social preview cards into assets/social/: one for each post
 * and home.png for the home and About pages.
 *
 * Reads the built site (default _site/, or pass a directory), so build first:
 *   bundle exec jekyll build && node _tools/social-cards/render.cjs
 * Name slugs (or "home") to render only those:
 *   node _tools/social-cards/render.cjs reading-my-own-duolingo-export home
 *
 * Titles, dates and reading times come from the home page, and thumbnails from
 * _includes/post-thumb.html. A post without a thumbnail keeps the card it has;
 * the script fails if such a post has no card, or was named explicitly.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const site = path.resolve(args[0] && fs.existsSync(path.join(args[0], 'index.html')) ? args.shift() : path.join(root, '_site'));
const only = new Set(args);
const out = path.join(root, 'assets', 'social');
const BASE = '/blogs';
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp' };

function serve() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (!p.startsWith(BASE)) { res.writeHead(404); return res.end(); }
      p = path.join(site, p.slice(BASE.length));
      if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
      if (!p.startsWith(site) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve(server));
  });
}

const thumbs = fs.readFileSync(path.join(root, '_includes', 'post-thumb.html'), 'utf8');
const thumbCss = fs.readFileSync(path.join(__dirname, 'thumbs.css'), 'utf8');
function thumb(tag) {
  const start = thumbs.indexOf(tag);
  return start < 0 ? '' : thumbs.slice(thumbs.indexOf('<svg', start), thumbs.indexOf('</svg>', start) + 6);
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function card(origin, post) {
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${origin}${BASE}/assets/css/main.css">
<style>
${thumbCss}
  html, body { margin: 0; width: 1200px; height: 630px; background: var(--bg); }
  .card { box-sizing: border-box; width: 1200px; height: 630px; padding: 72px 80px 64px;
    display: grid; grid-template-columns: 1fr 380px; grid-template-rows: auto 1fr auto; column-gap: 64px; }
  .site { grid-column: 1 / -1; font: 500 26px/1 var(--sans); color: var(--fg-2); letter-spacing: -0.01em; }
  .site span { color: var(--fg-3); font-weight: 400; }
  h1 { align-self: center; margin: 0; font: 500 66px/1.1 var(--serif); letter-spacing: -0.025em; color: var(--fg);
    text-wrap: balance; }
  .thumb { align-self: center; justify-self: end; width: 380px; }
  .thumb svg { width: 380px !important; height: auto !important; display: block; }
  .foot { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: end;
    font: 24px/1 var(--sans); color: var(--fg-3); border-top: 2px solid var(--line); padding-top: 26px; }
  .foot b { font-weight: 500; color: var(--accent); }
</style></head><body><div class="card">
  <div class="site">Teo’s blog${post.series ? ` <span>· ${esc(post.series)}</span>` : ''}</div>
  <h1>${esc(post.title)}</h1>
  <div class="thumb">${post.thumb}</div>
  <div class="foot"><span>${esc(post.meta)}</span><b>teozeng.dev/blogs</b></div>
</div></body></html>`;
}

(async () => {
  if (!fs.existsSync(path.join(site, 'index.html'))) {
    console.error(`No built site at ${site}. Run bundle exec jekyll build first.`);
    process.exit(1);
  }
  fs.mkdirSync(out, { recursive: true });
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

  await page.goto(`${origin}${BASE}/`, { waitUntil: 'networkidle' });
  const posts = await page.evaluate(() => [...document.querySelectorAll('.post-index > li')].map(li => {
    const text = selector => li.querySelector(selector).textContent.trim();
    const meta = text('.post-index-meta').split(' · ').slice(-2).filter(part => /figure|min read/.test(part));
    return { url: li.querySelector('.post-index-link').getAttribute('href'), title: text('.post-index-title'),
      meta: [text('time'), ...meta].join(' · ') };
  }));
  for (const post of posts) post.slug = path.basename(post.url, '.html');
  const unknown = [...only].filter(name => name !== 'home' && !posts.some(post => post.slug === name));
  if (unknown.length) { console.error(`No such post: ${unknown.join(', ')}`); process.exit(1); }

  let made = 0;
  const missing = [];
  async function write(name, data) {
    await page.setContent(card(origin, data), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(out, `${name}.png`) });
    made++;
    console.log(`wrote assets/social/${name}.png`);
  }

  if (!only.size || only.has('home')) {
    const title = await page.evaluate(() => document.querySelector('.blog-intro p').textContent.trim().replace(/\.$/, ''));
    await write('home', { title, meta: 'Writing', thumb: thumb('{%- else -%}') });
  }
  for (const post of posts) {
    if (only.size && !only.has(post.slug)) continue;
    // Read the series name and whether the post opts out of site branding from the post itself.
    await page.goto(origin + post.url, { waitUntil: 'domcontentloaded' });
    const info = await page.evaluate(() => ({
      neutral: !document.querySelector('meta[property="og:title"]'),
      series: document.querySelector('.series-title')?.textContent.trim() || ''
    }));
    if (info.neutral) { console.log(`skip ${post.slug} (neutral post)`); continue; }
    post.thumb = thumb(`when '${post.slug}'`);
    if (!post.thumb) {
      const hasCard = ['png', 'jpg'].some(ext => fs.existsSync(path.join(out, `${post.slug}.${ext}`)));
      if (hasCard && !only.has(post.slug)) console.log(`keep ${post.slug} (no thumbnail to render)`);
      else missing.push(post.slug);
      continue;
    }
    post.series = info.series;
    await write(post.slug, post);
  }
  await browser.close();
  server.close();
  console.log(`${made} cards`);
  if (missing.length) {
    console.error(`No thumbnail in _includes/post-thumb.html for: ${missing.join(', ')}`);
    process.exit(1);
  }
})();
