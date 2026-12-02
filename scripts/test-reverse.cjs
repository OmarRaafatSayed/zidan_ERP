const fs = require('fs');
// CP437 (IBM OEM) table: index = byte, value = Unicode char
const cp437 = JSON.parse(fs.readFileSync(__dirname + '/cp437-table.json', 'utf8'));
const rev = {};
cp437.forEach((ch, i) => { if (rev[ch] === undefined) rev[ch] = i; });

function revStr(s) {
  const bytes = [];
  for (const ch of s) {
    const b = rev[ch];
    if (b === undefined) return null;
    bytes.push(b);
  }
  try {
    const d = Buffer.from(bytes).toString('utf8');
    if (d.includes('\uFFFD')) return null;
    return d;
  } catch (e) { return null; }
}

const tests = [
  '\u2572\u00ba\u2598\u00e4\u2572\u066c',
  '\u2572\u00ba\u2598\u00e4\u2572\u066d\u2598\u00ea\u2598\u008a\u2572\u008a',
];
// use the real strings from i18n.ts instead: read raw
const t = fs.readFileSync('src/lib/i18n.ts', 'utf8');
const arBlock = t.slice(t.indexOf('const AR = {'), t.indexOf('const EN'));
const re = /'([^']*)'/g;
let m, ok = 0, fail = 0, ff = 0;
const failures = [];
while ((m = re.exec(arBlock))) {
  const v = m[1];
  if (!/[\u00C0-\u00FF\u2500-\u25FF]/.test(v)) continue;
  if (v.includes('\uFFFD')) { ff++; continue; }
  const d = revStr(v);
  if (d && /[\u0600-\u06FF]/.test(d)) ok++;
  else { fail++; failures.push(v); }
}
console.log('recovered:', ok, 'fail:', fail, 'contains-FFFD:', ff);
console.log(failures.slice(0, 5).map(s => JSON.stringify(s)).join('\n'));
console.log('sample:', JSON.stringify(revStr('\u2572\u00ba\u2598\u00e4\u2572\u066d\u2598\u00ea\u2598\u008a\u2572\u008a')));
