// Chinese player names already used on this site, for build.py.  node names.cjs GAMES.json OUT.json
const fs = require('fs'), path = require('path'), [, , games, out] = process.argv, D = path.join(__dirname, '../../assets/js/zh/');
const text = ['nba-league', 'apex-nba', 'lebron'].map(f => fs.readFileSync(D + f + '.js', 'utf8')).join('\n'), got = {};
for (const m of text.matchAll(/(['"])((?:(?!\1).)+)\1: '([^']*[一-鿿][^']*)'/g)) got[m[2].replace(/\\'/g, "'")] ??= m[3];
const key = s => s.normalize('NFKD').replace(/[\u0300-\u036f.]/g, '').replace(/ (Jr|II|III)$/, ''), by = Object.fromEntries(Object.entries(got).map(([k, v]) => [key(k), v]));
const own = JSON.parse(fs.readFileSync(path.join(__dirname, 'names_zh.json'), 'utf8')), G = JSON.parse(fs.readFileSync(games, 'utf8')), names = [...Object.values(G.names), ...Object.values(G.status).map(s => s[1])], z = {}, miss = [];
for (const n of new Set(names)) { const v = own[n] || got[n] || by[key(n)]; if (v) z[n] = v; else miss.push(n); }
fs.writeFileSync(out, JSON.stringify(z)); console.log(Object.keys(z).length, 'named; missing', miss);
