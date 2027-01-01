// Cut the small file the TeoGPT figures load first out of the published report and examples.
// node _tools/teogpt/play.cjs   (writes assets/data/teogpt/play.json)
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const dir = path.join(__dirname, '../../assets/data/teogpt/'), read = f => JSON.parse(fs.readFileSync(dir + f, 'utf8'));
const report = read('report.json'), { validation } = read('examples.json');

// Sentences to finish: the published paragraph's own index, and where the hidden part starts.
const hide = [
  ['en', 'How early can you tell who will win?'],
  ['en', 'Easy bots aim at where it is now.'],
  ['en', 'A film is source code, and making one is a build.'],
  ['en', 'Only one can remove the block that is actually there.'],
  ['zh', '代码是怎么把这些事情连在一起的。'],
  ['zh', '只有一个人能把它挖走。'],
  ['zh', '从模拟部分出发，一个也碰不到。'],
];
const sentences = hide.map(([lang, end]) => {
  const row = validation.find(r => r.lang === lang && r.target.endsWith(end));
  assert(row, end);
  const letters = [...row.target].length, perLetter = s => +(s * Buffer.byteLength(row.target) / letters).toFixed(3);
  return {
    lang, slug: row.slug, title: row.title, notes: row.prompt.split('\n\n').slice(1).join('\n\n'),
    before: row.target.slice(0, -end.length), hidden: end, glm: row.scores.glm.map(perLetter), inkling: row.scores.inkling.map(perLetter),
  };
});

const tasks = report.task_order, models = ['glm', 'inkling'], pick = (o, keys) => Object.fromEntries(keys.map(k => [k, o[k]]));
const out = {
  note: 'Cut from report.json and examples.json by _tools/teogpt/play.cjs. Scores are bits per byte; the sentences use bits per character of the whole paragraph.',
  sentences, tasks,
  train: pick(report.counts.train, [...tasks, 'all']), validation: pick(report.counts.validation, [...tasks, 'all']), oneGroup: 4103,
  scores: Object.fromEntries(tasks.map(k => [k, Object.fromEntries(models.map(m => [m, ['base', 'final'].map(p => report.scores[k][m][p].value)]))])),
  balanced: Object.fromEntries(models.map(m => [m, ['base', 'final'].map(p => report.scores.balanced[m][p].value)])),
  runs: Object.fromEntries(models.map(m => {
    const { monitor, timing } = report.dynamics.models[m], t0 = timing.train_start_s;
    return [m, { end: +((timing.last_update_s - t0) / 3600).toFixed(3), at: monitor.map(p => [p.step, +p.bpb.toFixed(4), +((p.elapsed_s - t0) / 3600).toFixed(3)]) }];
  })),
};
fs.writeFileSync(dir + 'play.json', JSON.stringify(out) + '\n');
console.log(fs.statSync(dir + 'play.json').size, 'bytes');
