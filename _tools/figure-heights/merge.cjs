const all = Object.assign({}, ...process.argv.slice(2).map(f => JSON.parse(require('fs').readFileSync(f, 'utf8'))));
console.log('{\n' + Object.keys(all).sort().filter(k => Object.keys(all[k]).length).map(k => JSON.stringify(k) + ': ' + JSON.stringify(all[k])).join(',\n') + '\n}');
