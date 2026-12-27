#!/usr/bin/env node
/* A local development server for Teo's blog emulating Jekyll's routes and
   the current Thinking Machines editorial layout (_layouts/default.html + post.html + home.html). */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const os = require('node:os');

let marked;
try {
  marked = require('marked').marked;
} catch {
  const runtime = process.env.CODEX_RUNTIME_NODE_MODULES ||
    path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
  marked = require(path.join(runtime, 'marked')).marked;
}

const ROOT = path.resolve(__dirname, '..');
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 4000;
const BASEURL = '/blogs';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.bin': 'application/octet-stream',
};

function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugify(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section';
}

function parseFrontMatter(fileContent) {
  const m = fileContent.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return { data: {}, content: fileContent };
  const rawYaml = m[1], body = m[2];
  const data = {};
  let currentKey = null;

  for (const line of rawYaml.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (line.startsWith('  - ')) {
      if (currentKey) {
        if (!Array.isArray(data[currentKey])) data[currentKey] = [];
        data[currentKey].push(line.slice(4).trim().replace(/^['"]|['"]$/g, ''));
      }
      continue;
    }
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      let val = kv[2].trim();
      if (val === '>-' || val === '>' || val === '|') {
        data[currentKey] = '';
      } else if (val.startsWith('"') && val.endsWith('"')) {
        data[currentKey] = val.slice(1, -1);
      } else if (val.startsWith("'") && val.endsWith("'")) {
        data[currentKey] = val.slice(1, -1);
      } else if (val === 'null') {
        data[currentKey] = null;
      } else if (val === 'true') {
        data[currentKey] = true;
      } else if (val === 'false') {
        data[currentKey] = false;
      } else if (val.length > 0) {
        data[currentKey] = val;
      }
    } else if (currentKey && (line.startsWith('  ') || line.startsWith('\t'))) {
      if (typeof data[currentKey] === 'string') {
        data[currentKey] = (data[currentKey] ? data[currentKey] + ' ' : '') + trimmed;
      }
    }
  }
  return { data, content: body };
}

function resolveLiquid(text) {
  return text
    .replace(/\{\%\s*post_url\s+(\d{4})-(\d{2})-(\d{2})-([^\s%]+)\s*\%\}/g, `${BASEURL}/$1/$2/$3/$4.html`)
    .replace(/\{\{\s*'([^']+)'\s*\|\s*relative_url\s*\}\}/g, `${BASEURL}$1`)
    .replace(/\{\{\s*"([^"]+)"\s*\|\s*relative_url\s*\}\}/g, `${BASEURL}$1`)
    .replace(/\{\{\s*site\.baseurl\s*\}\}/g, BASEURL)
    .replace(/\{\{\s*'([^']+)'\s*\|\s*file_exists\s*\}\}/g, 'true');
}

function addHeadingIds(html) {
  const seen = {};
  return html.replace(/<(h[23])>([\s\S]*?)<\/\1>/g, (_, tag, inner) => {
    let id = slugify(inner);
    if (seen[id]) { seen[id] += 1; id = `${id}-${seen[id]}`; } else seen[id] = 1;
    return `<${tag} id="${id}">${inner}</${tag}>`;
  });
}

function listAllPosts() {
  const dir = path.join(ROOT, '_posts');
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.markdown') || f.endsWith('.md'))
    .sort()
    .reverse()
    .map(file => {
      const m = file.match(/^(\d{4})-(\d{2})-(\d{2})-(.*)\.(markdown|md)$/);
      if (!m) return null;
      const [, yr, mo, da, slug] = m;
      const fullPath = path.join(dir, file);
      const raw = fs.readFileSync(fullPath, 'utf8');
      const { data, content } = parseFrontMatter(raw);
      return {
        file, fullPath, yr, mo, da, slug,
        url: `${BASEURL}/${yr}/${mo}/${da}/${slug}.html`,
        title: data.title || slug,
        desc: data.excerpt || data.description || '',
        deck: data.deck || '',
        kicker: data.kicker || '',
        series: data.series || '',
        dateStr: `${yr}-${mo}-${da}`,
        data, content,
      };
    })
    .filter(Boolean);
}

function renderShell({ title, desc, mainClass, headExtra = '', bodyHtml, recentPosts = [] }) {
  const isAbout = mainClass === 'index page-shell';
  const recentLinks = recentPosts.slice(0, 4)
    .map(p => `<li><a href="${p.url}">${escHtml(p.title)}</a></li>`).join('\n            ');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${escHtml(title)}</title>
  <meta name="description" content="${escHtml(desc)}">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect x='1' y='1' width='14' height='14' rx='3.5' fill='%23282828'/%3E%3Cpath d='M4.2 4.6h7.6v1.45H8.85V12H7.15V6.05H4.2z' fill='%23ffffff'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="${BASEURL}/assets/css/main.css">
  ${headExtra}
  <script defer src="${BASEURL}/assets/js/site.js"></script>
  <link rel="stylesheet" href="${BASEURL}/assets/css/hunt.css">
  <script defer src="${BASEURL}/assets/js/hunt.js"></script>
</head>
<body id="top">
  <a class="skip" href="#main">Skip to content</a>

  <header class="site-header" id="site-header">
    <a class="site-name" href="${BASEURL}/">Teo's blog</a>
    <nav class="top-nav" aria-label="Site">
      <a href="${BASEURL}/"${isAbout ? '' : ' aria-current="page"'}>Writing</a>
      <a href="${BASEURL}/#post-search">Search</a>
      <a href="${BASEURL}/about/"${isAbout ? ' aria-current="page"' : ''}>About</a>
      <a href="https://github.com/Sir-Teo">GitHub</a>
      <a href="https://www.youtube.com/@teozeng3999">YouTube</a>
      <a href="https://teozeng.dev">teozeng.dev</a>
    </nav>
    <button class="hamburger" type="button" aria-label="Open navigation menu" aria-expanded="false" aria-controls="mobile-menu">
      <span></span>
      <span></span>
      <span></span>
    </button>
  </header>

  <div class="mobile-menu-overlay" id="mobile-menu" hidden>
    <nav class="mobile-nav" aria-label="Mobile">
      <a href="${BASEURL}/"${isAbout ? '' : ' aria-current="page"'}>Writing</a>
      <a href="${BASEURL}/#post-search">Search</a>
      <a href="${BASEURL}/about/"${isAbout ? ' aria-current="page"' : ''}>About</a>
      <a href="https://github.com/Sir-Teo">GitHub</a>
      <a href="https://www.youtube.com/@teozeng3999">YouTube</a>
      <a href="https://teozeng.dev">teozeng.dev</a>
    </nav>
  </div>

  <div id="wrapper">
    <main id="main" class="${mainClass}">
      ${bodyHtml}
    </main>

    <footer id="footer" class="site-footer">
      <div class="footer-columns">
        <div class="footer-col">
          <h2>Writing</h2>
          <ul>
            <li><a href="${BASEURL}/">All posts</a></li>
            <li><a href="${BASEURL}/about/">About</a></li>
            <li><a href="${BASEURL}/feed.xml">RSS feed</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h2>Recent</h2>
          <ul>
            ${recentLinks}
          </ul>
        </div>
        <div class="footer-col">
          <h2>Connect</h2>
          <ul>
            <li><a href="https://teozeng.dev">teozeng.dev</a></li>
            <li><a href="https://github.com/Sir-Teo">GitHub</a></li>
            <li><a href="https://www.youtube.com/@teozeng3999">YouTube</a></li>
          </ul>
        </div>
      </div>
      <p class="footer-copyright">Teo's blog &copy; 2026</p>
    </footer>
  </div>
</body>
</html>`;
}

function renderPost(postPath) {
  const posts = listAllPosts();
  const idx = posts.findIndex(p => p.fullPath === postPath);
  const raw = fs.readFileSync(postPath, 'utf8');
  const { data, content: rawBody } = parseFrontMatter(raw);
  const resolvedBody = resolveLiquid(rawBody);

  // Handle markdown="1" inside <details> cleanly by parsing inner markdown blocks
  const preProcessed = resolvedBody.replace(
    /<details([^>]*)markdown="1"([^>]*)>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g,
    (_, a, b, sum, inner) => {
      const innerHtml = marked.parse(inner.trim(), { gfm: true, breaks: false });
      return `<details${a}${b}><summary>${sum}</summary>${innerHtml}</details>`;
    }
  );

  const htmlContent = addHeadingIds(marked.parse(preProcessed, { gfm: true, breaks: false }));

  const title = data.title || 'Post';
  const desc = data.description || '';
  const dateStr = data.date ? String(data.date).slice(0, 10) : '2026-12-02';
  const dObj = new Date(dateStr + 'T12:00:00Z');
  const dateFormatted = dObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

  const figs = (rawBody.match(/<figure\s+class="fig/g) || []).length;
  const plainWords = rawBody.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round((plainWords + 115) / 230));

  const styles = (data.styles || []).map(s => `<link rel="stylesheet" href="${BASEURL}${s}">`).join('\n  ');
  const scripts = (data.scripts || []).map(s => `<script defer src="${BASEURL}${s}"></script>`).join('\n  ');

  const thumbs = require('./post-thumb.cjs')();
  const prevPost = idx >= 0 && idx < posts.length - 1 ? posts[idx + 1] : null;
  const nextPost = idx > 0 ? posts[idx - 1] : null;

  // Same test as _layouts/default.html: KaTeX loads only on pages with math.
  const needsMath = data.math || ['$$', '\\(', '\\[', 'data-tex', 'math/tex'].some(t => resolvedBody.includes(t));
  const headExtra = `
${needsMath ? `  <link rel="stylesheet" href="${BASEURL}/assets/vendor/katex/katex.min.css">
  <link rel="stylesheet" href="${BASEURL}/assets/css/math.css">
  <script defer id="site-math-core" src="${BASEURL}/assets/vendor/katex/katex.min.js"></script>
  <script defer src="${BASEURL}/assets/vendor/katex/auto-render.min.js"></script>
  <script defer src="${BASEURL}/assets/js/math.js"></script>` : ''}
  ${styles}
  ${scripts}`;

  const bodyHtml = `
    <article class="post-article${data.article_class ? ' ' + escHtml(data.article_class) : ''}">
      <header class="post-heading post-head">
        <div class="post-masthead">
          <div>
            ${data.kicker ? `<p class="post-kicker">${escHtml(data.kicker)}</p>` : ''}
            <h1 class="post-title">${escHtml(title)}</h1>
          </div>
          ${data.neutral ? '' : `<div class="post-thumb-wrap" aria-hidden="true">${thumbs.get(posts[idx]?.slug) || thumbs.get('')}</div>`}
        </div>
        ${data.deck ? `<p class="post-subtitle post-deck">${escHtml(data.deck)}</p>` : ''}
        <div class="publish-metadata">
          <p class="meta post-date-meta">
            ${data.neutral ? '' : '<span class="post-author">Teo</span>'}
            <time datetime="${dateStr}">${dateFormatted}</time>
            ${figs > 0 ? `<span>${figs} ${figs === 1 ? 'figure' : 'figures'}</span>` : ''}
            <span>${minutes} min read</span>
          </p>
        </div>
      </header>

      <div class="post-content-shell">
        <div class="post-content content">
          ${htmlContent}
        </div>
      </div>

      <nav class="paginator post-nav" aria-label="More posts">
        <div class="paginator-prev">
          ${prevPost ? `<a rel="prev" href="${prevPost.url}"><span class="paginator-label">&larr; Previous</span><span class="paginator-title">${escHtml(prevPost.title)}</span></a>` : ''}
        </div>
        <div class="paginator-top"><a href="#top">Back to top</a></div>
        <div class="paginator-next">
          ${nextPost ? `<a rel="next" href="${nextPost.url}"><span class="paginator-label">Next &rarr;</span><span class="paginator-title">${escHtml(nextPost.title)}</span></a>` : ''}
        </div>
      </nav>
    </article>`;

  return renderShell({
    title: `${title} · Teo's blog`,
    desc,
    mainClass: 'post',
    headExtra,
    bodyHtml,
    recentPosts: posts,
  });
}

function parseSeries() {
  const file = path.join(ROOT, '_data', 'series.yml');
  if (!fs.existsSync(file)) return {};
  const series = {};
  let cur = null;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (!line.startsWith(' ')) {
      cur = line.split(':')[0].trim();
      series[cur] = {};
    } else if (cur && line.includes(':')) {
      const idx = line.indexOf(':');
      series[cur][line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  return series;
}

function renderSearch(posts) {
  // Share the input markup with Jekyll and build the series buttons locally.
  const layout = fs.readFileSync(path.join(ROOT, '_layouts', 'home.html'), 'utf8');
  const form = resolveLiquid(layout.match(/<form class="post-search"[\s\S]*?<\/form>/)[0])
    .replace('{{ site.posts.size }}', posts.length);
  const groups = { all: { title: 'All' }, ...parseSeries(), standalone: { title: 'Everything else', label: 'Other' } };
  const buttons = Object.entries(groups).map(([key, group]) => {
    const count = posts.filter(p => key === 'all' || (p.series || 'standalone') === key).length;
    return count ? `<button type="button" data-series="${escHtml(key)}" title="${escHtml(key === 'all' ? 'All posts' : group.title)}" aria-pressed="${key === 'all'}">${escHtml(group.label || group.title)} <span class="tab-count">${count}</span></button>` : '';
  }).join('');
  return `<div class="search-drawer" id="search-drawer" hidden>
    ${form}
    <div class="post-filters tabs" role="group" aria-label="Filter posts by series">${buttons}</div>
    <p class="search-status" id="search-status" role="status" aria-live="polite" aria-atomic="true"></p>
    <p class="search-empty" hidden><span>Check the spelling or try another word.</span><button type="button" hidden></button></p>
  </div>
  <script defer src="${BASEURL}/assets/js/search.js"></script>`;
}

function renderIndex() {
  const thumbs = require('./post-thumb.cjs')();
  const posts = listAllPosts();
  const items = posts.map(p => {
    const dObj = new Date(p.dateStr + 'T12:00:00Z');
    const dateFormatted = dObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    const figs = (p.content.match(/<figure\s+class="fig/g) || []).length;
    const plainWords = p.content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.round((plainWords + 115) / 230));
    return `
      <li data-series="${escHtml(p.series || 'standalone')}">
        <a class="post-item-link post-index-link" href="${p.url}">
          <time datetime="${p.dateStr}">${dateFormatted}</time>
          <div class="post-info post-index-body">
            <h2 class="post-title post-index-title">${escHtml(p.title)}</h2>
            ${p.data.summary ? `<p class="post-index-summary">${escHtml(p.data.summary)}</p>` : ''}
            <p class="post-index-excerpt" data-excerpt="${escHtml(p.desc)}" hidden></p>
            <p class="author-date post-index-meta">${figs > 0 ? `${figs} ${figs === 1 ? 'figure' : 'figures'} · ` : ''}${minutes} min read</p>
          </div>
          <div class="post-thumb-wrap" aria-hidden="true">${thumbs.get(p.slug) || thumbs.get('')}</div>
        </a>
      </li>`;
  }).join('\n');

  const bodyHtml = `
    <div class="home">
      ${resolveLiquid(parseFrontMatter(fs.readFileSync(path.join(ROOT, 'index.markdown'), 'utf8')).content)}
      ${renderSearch(posts)}
      <ol class="post-group post-index" id="posts" reversed>
        ${items}
      </ol>
    </div>`;

  return renderShell({
    title: "Teo's blog",
    desc: 'Things I build, explained with figures you can play with.',
    mainClass: 'index list section-blog',
    bodyHtml,
    recentPosts: posts,
  });
}

function handleRequest(req, res) {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);

  if (urlPath === '/' || urlPath === '/blogs') {
    res.writeHead(302, { Location: `${BASEURL}/` });
    res.end();
    return;
  }

  const cleanPath = urlPath.startsWith(BASEURL) ? urlPath.slice(BASEURL.length) || '/' : urlPath;

  if (cleanPath === '/' || cleanPath === '/index.html') {
    res.writeHead(200, { 'Content-Type': MIME['.html'] });
    res.end(renderIndex());
    return;
  }

  if (cleanPath === '/search.json') {
    const series = parseSeries();
    const entries = listAllPosts().map(post => ({
      url: post.url,
      keywords: [post.data.tags, post.data.categories, post.data.description, series[post.series]?.title].flat().filter(Boolean).join(' '),
      content: marked.parse(resolveLiquid(post.content)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '),
    }));
    res.writeHead(200, { 'Content-Type': MIME['.json'] });
    res.end(JSON.stringify(entries));
    return;
  }

  if (cleanPath === '/about/' || cleanPath === '/about') {
    const { data, content } = parseFrontMatter(fs.readFileSync(path.join(ROOT, 'about.markdown'), 'utf8'));
    res.writeHead(200, { 'Content-Type': MIME['.html'] });
    res.end(renderShell({
      title: data.title,
      desc: data.description,
      mainClass: 'index page-shell',
      bodyHtml: `<article class="page">
        <header class="page-heading"><h1 class="blog-page-title">${escHtml(data.title)}</h1></header>
        <div class="post-content content">${marked.parse(resolveLiquid(content))}</div>
      </article>`,
      recentPosts: listAllPosts(),
    }));
    return;
  }

  const postMatch = cleanPath.match(/^\/(\d{4})\/(\d{2})\/(\d{2})\/([^/]+)\.html$/);
  if (postMatch) {
    const [, yr, mo, da, slug] = postMatch;
    const postPath = path.join(ROOT, '_posts', `${yr}-${mo}-${da}-${slug}.markdown`);
    const altPath = path.join(ROOT, '_posts', `${yr}-${mo}-${da}-${slug}.md`);
    const target = fs.existsSync(postPath) ? postPath : fs.existsSync(altPath) ? altPath : null;
    if (target) {
      res.writeHead(200, { 'Content-Type': MIME['.html'] });
      res.end(renderPost(target));
      return;
    }
  }

  const filePath = path.join(ROOT, cleanPath.replace(/^\//, ''));
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(fs.readFileSync(filePath));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('404 Not Found');
}

const server = http.createServer(handleRequest);
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Server running at http://localhost:${PORT}${BASEURL}/`);
  console.log(`Latest NBA post: http://localhost:${PORT}${BASEURL}/2026/12/02/reading-the-whole-nba-in-2-76-million-rows.html`);
});
