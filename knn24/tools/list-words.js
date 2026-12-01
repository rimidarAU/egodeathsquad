/* Lists every word the anchors can say, one per line. Used by build-lexicon.py; not part of the site. */
const path = require('path'), fs = require('fs');
global.window = {};
require(path.join(__dirname, '..', 'script.js'));
const S = window.KNNScript, words = new Set();
const add = (text) => { for (const w of text.toLowerCase().replace(/[‘’]/g, "'").replace(/\\'/g, "'").match(/[a-z]+(?:'[a-z]+)*/g) || []) words.add(w); };
let prev = null;
for (let i = 0; i < 400; i++) {
  const h = S.newHour(prev); let t = 0;
  while (t < 3300) { add(S.nextTurn(h, S.phaseAt(t).kind).text); t += 4; }
  prev = h;
}
// every quoted string in the script as well, in case a rare line never came up
const src = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
for (const m of src.matchAll(/(["'])((?:\\.|(?!\1).)*)\1/g)) add(m[2]);
'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand and'.split(' ').forEach((w) => words.add(w));
console.log([...words].sort().join('\n'));
