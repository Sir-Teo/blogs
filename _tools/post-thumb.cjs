// Read the same inline art as Jekyll, including the default for the home card.
const fs = require('node:fs');
const path = require('node:path');

module.exports = function loadThumbnails() {
  const source = fs.readFileSync(path.join(__dirname, '..', '_includes', 'post-thumb.html'), 'utf8');
  const drawings = new Map();
  for (const match of source.matchAll(/{%- (?:when '([^']+)'|else) -%}[^{}]*?(<svg[\s\S]*?<\/svg>)/g)) {
    drawings.set(match[1] || '', match[2]);
  }
  return drawings;
};
