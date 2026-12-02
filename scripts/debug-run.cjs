const fs = require('fs');
const path = require('path');
const table = fs.readFileSync(path.join(__dirname, 'cp437-table.txt'), 'ascii').split(',').map(Number);
const cp437Rev = new Map();
table.forEach((cp, b) => { if (!cp437Rev.has(cp)) cp437Rev.set(cp, b); });

function encodeLine(line, codec) {
  const bytes = [];
  for (const ch of line) {
    const cp = ch.codePointAt(0);
    if (cp < 0x80) { bytes.push(cp); continue; }
    const b = codec === 'latin1' ? (cp <= 0xff ? cp : null) : cp437Rev.get(cp);
    if (b === null || b === undefined) return null;
    bytes.push(b);
  }
  return Buffer.from(bytes);
}

function tryLine(line, codec) {
  const bytes = encodeLine(line, codec);
  if (bytes === null) return null;
  const dec = bytes.toString('utf8');
  if (/[\u0080-\u009F]/.test(dec)) return null;
  const arabic = /[\u0600-\u06FF]/.test(dec);
  const punct = /[\u2500-\u257F\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u0152\u0153]/.test(dec);
  const changed = dec !== line;
  if (changed && (arabic || punct)) return dec;
  return null;
}

const text = fs.readFileSync('src/app/departments/page.tsx', 'utf8');
const lines = text.split('\n');
let ok = 0, fail = 0, fffd = 0;
lines.forEach((raw, idx) => {
  const line = raw.replace(/\r$/, '');
  if (!/[^\x00-\x7F]/.test(line)) return;
  let best = null;
  for (const codec of ['latin1', 'cp437']) {
    const dec = tryLine(line, codec);
    if (dec) { best = dec; break; }
  }
  if (best) { ok++; if (best.includes('\uFFFD')) fffd++; }
  else { fail++; if (fail <= 3) console.log('FAIL line', idx + 1, JSON.stringify(line.slice(0, 100))); }
});
console.log('ok:', ok, 'fail:', fail, 'with-fffd:', fffd);
