// The browser's models against PyTorch. export.py saved what each model answers to one text; this asks the browser code the same.
//   node _tools/zero-to-hero/check.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '../..'), data = path.join(root, 'assets/data/zero');
const window = { matchMedia: () => ({ matches: false }) }, document = { querySelector: () => null, documentElement: { lang: 'en' }, currentScript: null };
window.QuietKit = new Proxy({ L: a => a }, { get: (t, k) => t[k] || (() => ({})) });
const fetch = async url => { const f = path.join(data, path.basename(url)); return { ok: fs.existsSync(f), status: 404, json: async () => JSON.parse(fs.readFileSync(f)), text: async () => fs.readFileSync(f, 'utf8'), arrayBuffer: async () => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } }; };
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/js/zero-kit.js'), 'utf8'), { window, document, fetch, console, setTimeout, clearTimeout, performance, TextDecoder, ResizeObserver: class { observe() {} } });
const Z = window.ZeroKit, saved = n => { const f = path.join(__dirname, 'checks', n + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : null; };
const gap = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
(async () => {
  let bad = 0; const tell = (n, g, limit) => { if (!(g < limit)) bad++; console.log(n.padEnd(10), g < limit ? 'ok' : 'DIFFERENT', g.toExponential(1)); };
  for (const n of ['embed', 'gpt', 'pieces', 'assistant', 'cheat']) {
    const want = saved(n); if (!want || !fs.existsSync(path.join(data, n + '.bin'))) { console.log(n.padEnd(10), 'not exported'); continue; }
    const m = await Z.weights(n);
    if (n === 'embed') { tell(n, gap(want.p, Array.from(Z.mlp(m).run(want.text).p)), 1e-4); continue; }
    if (want.text) { const ids = Z.pieces(m).encode(want.text); if (ids.join() !== want.ids.join()) { bad++; console.log(n, 'cuts the text differently', ids.join(' '), '/', want.ids.join(' ')); } }
    tell(n, gap(want.scores, Array.from(Z.gpt(m).scores(want.ids))), 1e-2);
  }
  process.exit(bad ? 1 : 0);
})();
